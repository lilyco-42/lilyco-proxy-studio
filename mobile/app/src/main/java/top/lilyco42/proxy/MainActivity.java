package top.lilyco42.proxy;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.net.VpnService;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import org.json.JSONTokener;

public final class MainActivity extends Activity {
    private static final int VPN_PERMISSION = 100;
    private static final String TOKEN_SCRIPT = "location.origin === 'https://lilyco42.top' ? "
        + "(localStorage.getItem('lilyco42_wallet_session') ?? sessionStorage.getItem('lilyco42_wallet_session') ?? '') : ''";
    private final Handler handler = new Handler(Looper.getMainLooper());
    private WebView portal;
    private Button connection;
    private TextView status;
    private String pendingToken;
    private final Runnable updates = new Runnable() {
        @Override public void run() {
            refresh();
            handler.postDelayed(this, 750);
        }
    };

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(Color.rgb(23, 27, 34));
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(23, 27, 34));
        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                var bars = insets.getInsets(android.view.WindowInsets.Type.systemBars());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        }
        LinearLayout navigation = new LinearLayout(this);
        addButton(navigation, R.string.account, () -> load("/#/home"));
        addButton(navigation, R.string.shop, () -> load("/#/shop"));
        connection = addButton(navigation, R.string.connect, this::toggle);
        root.addView(navigation);
        status = new TextView(this);
        status.setTextColor(Color.rgb(198, 215, 237));
        status.setPadding(dp(14), dp(4), dp(14), dp(8));
        status.setAccessibilityLiveRegion(TextView.ACCESSIBILITY_LIVE_REGION_POLITE);
        root.addView(status);

        portal = new WebView(this);
        portal.setBackgroundColor(Color.rgb(23, 27, 34));
        WebSettings settings = portal.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        portal.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return request.isForMainFrame() && !allowed(request.getUrl());
            }
        });
        root.addView(portal, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(root);
        load("/#/home");
    }

    private Button addButton(LinearLayout row, int label, Runnable action) {
        Button button = new Button(this);
        button.setText(label);
        button.setTextSize(13);
        button.setMinHeight(dp(48));
        button.setPadding(dp(4), 0, dp(4), 0);
        button.setOnClickListener(view -> action.run());
        row.addView(button, new LinearLayout.LayoutParams(0, -2, 1));
        return button;
    }

    private int dp(int pixels) { return (int) (pixels * getResources().getDisplayMetrics().density); }
    private void load(String path) { portal.loadUrl(ProfileClient.ORIGIN + path); }

    private static boolean allowed(Uri url) {
        if (!"https".equals(url.getScheme()) || url.getPort() != -1 || url.getUserInfo() != null) return false;
        String host = url.getHost();
        if ("lilyco42.top".equals(host)) return true;
        if (host == null) return false;
        for (String provider : new String[]{"alipay.com", "afdian.net", "afdian.com", "stripe.com"}) {
            if (host.equals(provider) || host.endsWith("." + provider)) return true;
        }
        return false;
    }

    private void toggle() {
        if (LilycoVpnService.isActive()) {
            stopService(new Intent(this, LilycoVpnService.class));
            return;
        }
        connection.setEnabled(false);
        portal.evaluateJavascript(TOKEN_SCRIPT, value -> {
            try {
                Object parsed = new JSONTokener(value).nextValue();
                if (!(parsed instanceof String token) || !ProfileClient.validToken(token)) {
                    Toast.makeText(this, R.string.login_required, Toast.LENGTH_SHORT).show();
                    return;
                }
                pendingToken = token;
                Intent request = VpnService.prepare(this);
                if (request == null) startVpn();
                else startActivityForResult(request, VPN_PERMISSION);
            } catch (Exception ignored) {
                Toast.makeText(this, R.string.login_required, Toast.LENGTH_SHORT).show();
            } finally {
                refresh();
            }
        });
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != VPN_PERMISSION) return;
        if (result == RESULT_OK) startVpn();
        else {
            pendingToken = null;
            Toast.makeText(this, R.string.vpn_permission, Toast.LENGTH_SHORT).show();
        }
    }

    private void startVpn() {
        String token = pendingToken;
        pendingToken = null;
        if (token == null) return;
        startForegroundService(new Intent(this, LilycoVpnService.class).putExtra(LilycoVpnService.TOKEN, token));
    }

    private void refresh() {
        boolean active = LilycoVpnService.isActive();
        connection.setEnabled(!LilycoVpnService.isStarting() && pendingToken == null);
        connection.setText(active ? R.string.disconnect : R.string.connect);
        status.setText(LilycoVpnService.isStarting() ? R.string.connecting
            : active ? R.string.connected : LilycoVpnService.failed() ? R.string.vpn_failed : R.string.disconnected);
    }

    @Override protected void onResume() { super.onResume(); handler.post(updates); }
    @Override protected void onPause() { handler.removeCallbacks(updates); super.onPause(); }
    @Override protected void onDestroy() { portal.destroy(); super.onDestroy(); }
}
