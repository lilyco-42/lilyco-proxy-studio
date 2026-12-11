package top.lilyco42.proxy;

import android.app.Activity;
import android.app.Instrumentation;
import android.os.Bundle;
import io.nekohasekai.libbox.Libbox;
import io.nekohasekai.libbox.SetupOptions;
import java.io.IOException;
import org.json.JSONObject;

public final class VpnSmoke extends Instrumentation {
    @Override public void onCreate(Bundle arguments) {
        super.onCreate(arguments);
        start();
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        try {
            verifyMissingConnectionOwner();
            var context = getTargetContext();
            var options = new SetupOptions();
            options.setBasePath(context.getFilesDir().getAbsolutePath());
            options.setWorkingPath(context.getFilesDir().getAbsolutePath());
            options.setTempPath(context.getCacheDir().getAbsolutePath());
            Libbox.setup(options);
            String profile = ProfileClient.config(new JSONObject("""
                {"outbounds":[{"type":"shadowsocks","tag":"fixture","server":"127.0.0.1",
                "server_port":19001,"method":"aes-128-gcm","password":"client-test-only"}]}
                """));
            Libbox.checkConfig(profile);
            result.putString("stream", "Android native library loaded and accepted the VPN subscription configuration");
            finish(Activity.RESULT_OK, result);
        } catch (Exception | LinkageError error) {
            result.putString("stream", error.toString());
            finish(Activity.RESULT_CANCELED, result);
        }
    }

    private static void verifyMissingConnectionOwner() {
        try {
            new LilycoVpnService().findConnectionOwner(6, "127.0.0.1", 12000, "127.0.0.1", 443);
            throw new IllegalStateException("The platform callback must report unavailable connection attribution");
        } catch (IOException expected) {
            // libbox handles a platform error before reading the connection owner.
        }
    }
}
