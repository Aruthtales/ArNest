package id.aruthtales.arnest;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

// Update langsung dari dalam aplikasi: unduh APK dari URL manifest
// (domain ArNest sendiri), verifikasi SHA-256 sebelum memasang,
// lalu serahkan ke installer Android. Pengguna tidak diarahkan ke
// halaman GitHub mana pun.
@CapacitorPlugin(name = "PembaruanArNest")
public class PembaruanPlugin extends Plugin {

    @PluginMethod
    public void versiTerpasang(PluginCall call) {
        try {
            PackageInfo info = getContext().getPackageManager()
                    .getPackageInfo(getContext().getPackageName(), 0);
            JSObject hasil = new JSObject();
            hasil.put("versionCode", info.getLongVersionCode());
            hasil.put("versionName", info.versionName);
            call.resolve(hasil);
        } catch (Exception e) {
            call.reject("Versi terpasang tidak terbaca.");
        }
    }

    @PluginMethod
    public void unduhDanPasang(PluginCall call) {
        String urlApk = call.getString("urlApk");
        String sha256 = call.getString("sha256");
        if (urlApk == null || !urlApk.startsWith("https://")
                || sha256 == null || sha256.length() != 64) {
            call.reject("Data pembaruan tidak lengkap.");
            return;
        }
        // Android meminta izin khusus memasang aplikasi; bila belum
        // diberikan, arahkan ke pengaturan izin aplikasi ini.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !getContext().getPackageManager().canRequestPackageInstalls()) {
            Intent izin = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getContext().getPackageName()));
            izin.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(izin);
            call.reject("IZIN_PASANG");
            return;
        }
        new Thread(() -> {
            try {
                File berkas = unduh(urlApk);
                String sidik = sha256Hex(berkas);
                if (!sidik.equalsIgnoreCase(sha256)) {
                    // Berkas tidak cocok dengan manifest: jangan pasang.
                    berkas.delete();
                    call.reject("Berkas unduhan tidak cocok dengan sidik jari manifest. Pemasangan dibatalkan.");
                    return;
                }
                Uri uri = FileProvider.getUriForFile(
                        getContext(),
                        getContext().getPackageName() + ".fileprovider",
                        berkas);
                Intent pasang = new Intent(Intent.ACTION_VIEW);
                pasang.setDataAndType(uri, "application/vnd.android.package-archive");
                pasang.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                        | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(pasang);
                call.resolve();
            } catch (Exception e) {
                call.reject("Unduhan gagal: " + e.getMessage());
            }
        }).start();
    }

    private File unduh(String urlApk) throws Exception {
        HttpURLConnection koneksi =
                (HttpURLConnection) new URL(urlApk).openConnection();
        koneksi.setConnectTimeout(15000);
        koneksi.setReadTimeout(30000);
        koneksi.setInstanceFollowRedirects(true);
        int kode = koneksi.getResponseCode();
        if (kode < 200 || kode >= 300) {
            throw new Exception("server menjawab " + kode);
        }
        long total = koneksi.getContentLengthLong();
        File berkas = new File(getContext().getCacheDir(), "arnest-pembaruan.apk");
        try (InputStream masuk = koneksi.getInputStream();
             FileOutputStream keluar = new FileOutputStream(berkas)) {
            byte[] penyangga = new byte[64 * 1024];
            long terbaca = 0;
            int n;
            int persenTerakhir = -1;
            while ((n = masuk.read(penyangga)) != -1) {
                keluar.write(penyangga, 0, n);
                terbaca += n;
                if (total > 0) {
                    int persen = (int) (terbaca * 100 / total);
                    if (persen != persenTerakhir) {
                        persenTerakhir = persen;
                        JSObject peristiwa = new JSObject();
                        peristiwa.put("persen", persen);
                        notifyListeners("progresUnduh", peristiwa);
                    }
                }
            }
        }
        return berkas;
    }

    private String sha256Hex(File berkas) throws Exception {
        MessageDigest pencerna = MessageDigest.getInstance("SHA-256");
        try (InputStream masuk = new java.io.FileInputStream(berkas)) {
            byte[] penyangga = new byte[64 * 1024];
            int n;
            while ((n = masuk.read(penyangga)) != -1) {
                pencerna.update(penyangga, 0, n);
            }
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : pencerna.digest()) {
            hex.append(String.format("%02x", b));
        }
        return hex.toString();
    }
}
