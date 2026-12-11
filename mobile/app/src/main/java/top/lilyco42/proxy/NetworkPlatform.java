package top.lilyco42.proxy;

import android.net.ConnectivityManager;
import android.net.LinkProperties;
import android.net.Network;
import android.net.NetworkCapabilities;
import io.nekohasekai.libbox.Libbox;
import io.nekohasekai.libbox.NetworkInterfaceIterator;
import io.nekohasekai.libbox.StringIterator;
import java.net.NetworkInterface;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.List;

final class NetworkPlatform {
    static NetworkInterfaceIterator interfaces(ConnectivityManager manager) throws Exception {
        var interfaces = new ArrayList<io.nekohasekai.libbox.NetworkInterface>();
        for (Network network : manager.getAllNetworks()) {
            LinkProperties link = manager.getLinkProperties(network);
            NetworkCapabilities caps = manager.getNetworkCapabilities(network);
            if (link == null || caps == null || link.getInterfaceName() == null) continue;
            NetworkInterface system = NetworkInterface.getByName(link.getInterfaceName());
            if (system == null) continue;
            var item = new io.nekohasekai.libbox.NetworkInterface();
            item.setName(link.getInterfaceName());
            item.setIndex(system.getIndex());
            item.setMTU(system.getMTU());
            item.setFlags(system.isUp() ? 65 : 0);
            item.setType(type(caps));
            item.setMetered(!caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED));
            var addresses = new ArrayList<String>();
            for (var address : link.getLinkAddresses()) addresses.add(address.toString());
            item.setAddresses(strings(addresses));
            var dns = new ArrayList<String>();
            for (var address : link.getDnsServers()) dns.add(address.getHostAddress());
            item.setDNSServer(strings(dns));
            item.setGateway(strings(Collections.emptyList()));
            interfaces.add(item);
        }
        var values = interfaces.iterator();
        return new NetworkInterfaceIterator() {
            @Override public boolean hasNext() { return values.hasNext(); }
            @Override public io.nekohasekai.libbox.NetworkInterface next() { return values.next(); }
        };
    }

    private static StringIterator strings(List<String> values) {
        Iterator<String> iterator = values.iterator();
        return new StringIterator() {
            @Override public boolean hasNext() { return iterator.hasNext(); }
            @Override public int len() { return values.size(); }
            @Override public String next() { return iterator.next(); }
        };
    }

    private static int type(NetworkCapabilities caps) {
        if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) return Libbox.InterfaceTypeWIFI;
        if (caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) return Libbox.InterfaceTypeCellular;
        if (caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) return Libbox.InterfaceTypeEthernet;
        return Libbox.InterfaceTypeOther;
    }
}
