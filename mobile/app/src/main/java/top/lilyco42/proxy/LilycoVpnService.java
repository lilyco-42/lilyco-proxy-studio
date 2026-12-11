package top.lilyco42.proxy;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.IpPrefix;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.VpnService;
import android.os.Build;
import android.os.ParcelFileDescriptor;
import io.nekohasekai.libbox.*;
import java.io.IOException;
import java.net.InetAddress;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class LilycoVpnService extends VpnService implements PlatformInterface, CommandServerHandler {
    static final String TOKEN = "subscription-token";
    private static final String STOP = "top.lilyco42.proxy.STOP";
    private static final int NOTIFICATION_ID = 101;
    private static boolean setup;
    private static volatile boolean starting;
    private static volatile boolean active;
    private static volatile boolean failed;
    private static final ExecutorService worker = Executors.newSingleThreadExecutor();
    private volatile boolean closing;
    private CommandServer server;
    private ParcelFileDescriptor tunnel;
    private ConnectivityManager.NetworkCallback networkCallback;

    static boolean isStarting() { return starting; }
    static boolean isActive() { return active; }
    static boolean failed() { return failed; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && STOP.equals(intent.getAction())) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (starting || active) return START_NOT_STICKY;
        String token = intent == null ? null : intent.getStringExtra(TOKEN);
        if (!ProfileClient.validToken(token)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        starting = true;
        failed = false;
        startForeground(NOTIFICATION_ID, notification(getString(R.string.connecting)));
        worker.execute(() -> startTunnel(token));
        return START_NOT_STICKY;
    }

    private void startTunnel(String token) {
        try {
            String config = ProfileClient.download(token);
            if (closing) return;
            initializeCore();
            Libbox.checkConfig(config);
            server = new CommandServer(this, this);
            server.start();
            server.startOrReloadService(config, new OverrideOptions());
            if (!closing) {
                active = true;
                getSystemService(NotificationManager.class).notify(NOTIFICATION_ID,
                    notification(getString(R.string.connected)));
            }
        } catch (Exception | LinkageError failure) {
            failed = !closing;
            stopSelf();
        } finally {
            starting = false;
        }
    }

    private synchronized void initializeCore() throws Exception {
        if (setup) return;
        var options = new SetupOptions();
        options.setBasePath(getFilesDir().getAbsolutePath());
        options.setWorkingPath(getFilesDir().getAbsolutePath());
        options.setTempPath(getCacheDir().getAbsolutePath());
        options.setFixAndroidStack(true);
        options.setCommandServerSecret(UUID.randomUUID().toString());
        options.setLogMaxLines(64);
        options.setAppVersion("0.1.1");
        Libbox.setup(options);
        setup = true;
    }

    private android.app.Notification notification(String body) {
        var manager = getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel("lilyco-vpn", "Lilyco Proxy", NotificationManager.IMPORTANCE_LOW));
        var open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        var stop = PendingIntent.getService(this, 1, new Intent(this, LilycoVpnService.class).setAction(STOP),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new android.app.Notification.Builder(this, "lilyco-vpn")
            .setContentTitle(getString(R.string.app_name)).setContentText(body).setSmallIcon(R.drawable.ic_lilyco)
            .setOngoing(true).setContentIntent(open)
            .addAction(new android.app.Notification.Action.Builder(null, getString(R.string.disconnect), stop).build())
            .build();
    }

    @Override public int openTun(TunOptions options) throws Exception {
        if (closing || prepare(this) != null) throw new IOException("VPN permission unavailable");
        Builder builder = new Builder().setSession("Lilyco Proxy").setMtu(options.getMTU());
        builder.addDisallowedApplication(getPackageName());
        if (Build.VERSION.SDK_INT >= 29) builder.setMetered(false);
        addAddresses(builder, options.getInet4Address());
        addAddresses(builder, options.getInet6Address());
        if (options.getAutoRoute()) {
            StringIterator dns = options.getDNSServerAddress();
            while (dns.hasNext()) builder.addDnsServer(dns.next());
            addRoutes(builder, options.getInet4RouteRange(), "0.0.0.0");
            addRoutes(builder, options.getInet6RouteRange(), "::");
        }
        tunnel = builder.establish();
        if (tunnel == null) throw new IOException("Could not establish VPN");
        return tunnel.getFd();
    }

    private static void addAddresses(Builder builder, RoutePrefixIterator addresses) {
        while (addresses.hasNext()) {
            RoutePrefix address = addresses.next();
            builder.addAddress(address.address(), address.prefix());
        }
    }

    private static void addRoutes(Builder builder, RoutePrefixIterator routes, String defaultAddress) throws IOException {
        if (!routes.hasNext()) {
            builder.addRoute(defaultAddress, 0);
            return;
        }
        while (routes.hasNext()) {
            RoutePrefix route = routes.next();
            if (Build.VERSION.SDK_INT >= 33) builder.addRoute(new IpPrefix(InetAddress.getByName(route.address()), route.prefix()));
            else builder.addRoute(route.address(), route.prefix());
        }
    }

    @Override public void autoDetectInterfaceControl(int fd) throws Exception {
        if (!protect(fd)) throw new IOException("Could not protect upstream socket");
    }

    @Override public void startDefaultInterfaceMonitor(InterfaceUpdateListener listener) {
        var manager = getSystemService(ConnectivityManager.class);
        networkCallback = new ConnectivityManager.NetworkCallback() {
            @Override public void onLinkPropertiesChanged(Network network, android.net.LinkProperties link) {
                if (!network.equals(manager.getActiveNetwork())) return;
                updateDefaultInterface(manager, listener);
            }
            @Override public void onLost(Network network) { updateDefaultInterface(manager, listener); }
        };
        manager.registerDefaultNetworkCallback(networkCallback);
        updateDefaultInterface(manager, listener);
    }

    private static void updateDefaultInterface(ConnectivityManager manager, InterfaceUpdateListener listener) {
        Network network = manager.getActiveNetwork();
        if (network == null) return;
        var link = manager.getLinkProperties(network);
        var caps = manager.getNetworkCapabilities(network);
        if (link == null || caps == null || link.getInterfaceName() == null) return;
        try {
            var iface = java.net.NetworkInterface.getByName(link.getInterfaceName());
            if (iface != null) listener.updateDefaultInterface(iface.getName(), iface.getIndex(),
                !caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED), false);
        } catch (IOException ignored) {
            // The interface can disappear while Android reports a handover.
        }
    }

    @Override public void closeDefaultInterfaceMonitor(InterfaceUpdateListener listener) {
        if (networkCallback == null) return;
        getSystemService(ConnectivityManager.class).unregisterNetworkCallback(networkCallback);
        networkCallback = null;
    }

    @Override public NetworkInterfaceIterator getInterfaces() throws Exception {
        return NetworkPlatform.interfaces(getSystemService(ConnectivityManager.class));
    }

    @Override public void onRevoke() { stopSelf(); }
    @Override public void serviceStop() { new android.os.Handler(getMainLooper()).post(this::stopSelf); }
    @Override public void onDestroy() {
        closing = true;
        starting = false;
        active = false;
        worker.execute(this::closeTunnel);
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }

    private void closeTunnel() {
        try {
            if (server != null) server.closeService();
        } catch (Exception ignored) {
            // Closing the tunnel descriptor still releases Android's VPN.
        } finally {
            if (server != null) server.close();
            if (tunnel != null) {
                try { tunnel.close(); } catch (IOException ignored) {}
            }
        }
    }

    @Override public boolean usePlatformAutoDetectInterfaceControl() { return true; }
    @Override public boolean includeAllNetworks() { return false; }
    @Override public boolean underNetworkExtension() { return false; }
    @Override public boolean usePlatformBridge() { return false; }
    @Override public boolean usePlatformShell() { return false; }
    @Override public LocalDNSTransport localDNSTransport() { return null; }
    @Override public ConnectionOwner findConnectionOwner(int protocol, String source, int sourcePort, String destination, int destinationPort) throws IOException {
        throw new IOException("Connection owner attribution is unavailable");
    }
    @Override public WIFIState readWIFIState() { return null; }
    @Override public String tailscaleHostname() { return ""; }
    @Override public void registerMyInterface(String name) {}
    @Override public void clearDNSCache() {}
    @Override public void sendNotification(io.nekohasekai.libbox.Notification notification) {}
    @Override public void cancelNotification(String identifier, int type) {}
    @Override public void startNeighborMonitor(NeighborUpdateListener listener) {}
    @Override public void closeNeighborMonitor(NeighborUpdateListener listener) {}
    @Override public void serviceReload() {}
    @Override public SystemProxyStatus getSystemProxyStatus() { return new SystemProxyStatus(); }
    @Override public void setSystemProxyEnabled(boolean enabled) {}
    @Override public void writeDebugMessage(String message) {}
    @Override public void triggerNativeCrash() throws IOException { throw unavailable(); }
    @Override public int connectSSHAgent() throws IOException { throw unavailable(); }
    @Override public void checkPlatformShell() throws IOException { throw unavailable(); }
    @Override public BridgeSession createBridge(BridgeOptions options) throws IOException { throw unavailable(); }
    @Override public String lookupSFTPServer() throws IOException { throw unavailable(); }
    @Override public PlatformUser lookupUser(String name) throws IOException { throw unavailable(); }
    @Override public ShellSession openShellSession(PlatformUser user, String path, StringIterator env, String term, int width, int height) throws IOException { throw unavailable(); }
    @Override public String readSystemSSHHostKey() throws IOException { throw unavailable(); }

    private static IOException unavailable() { return new IOException("Operation unavailable on Android"); }
}
