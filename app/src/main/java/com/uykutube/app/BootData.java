package com.uykutube.app;

import org.json.JSONArray;
import org.json.JSONObject;

/* Ön script'in belge başında köprüden (FireTube.boot) okuduğu açılış verisi.
   Ön script WebView'in belge başlangıcı betiği olarak kayıtlıyken Android
   dinamik değerleri betiğin önüne gömemez (betik bir kez kaydedilir); TV
   bayrağı, güncel reklam anahtarları ve önceki duraklatma her belgede buradan
   okunur. Çıktı JSON'dur: sayfada eval gerekmez (YouTube Trusted Types
   uyguluyor), ham metin sayfaya gitmez. */
final class BootData {
    private BootData() {
    }

    /** adKeysJson / uboKeysJson: doğrulanmış JSON dizi metni ya da null/boş. */
    static String json(boolean tv, boolean tvCaptions, String adKeysJson, String uboKeysJson,
                       boolean hold, String holdOwner) {
        try {
            JSONObject o = new JSONObject();
            o.put("tv", tv);
            o.put("cap", tvCaptions);
            o.put("adKeys", array(adKeysJson));
            o.put("ubo", array(uboKeysJson));
            o.put("hold", hold);
            o.put("owner", holdOwner == null ? JSONObject.NULL : holdOwner);
            return o.toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    // bozuk ya da dizi olmayan metin bütün veriyi düşürmesin: o alan boş geçer
    private static Object array(String json) {
        if (json == null || json.isEmpty()) return JSONObject.NULL;
        try {
            return new JSONArray(json);
        } catch (Exception e) {
            return JSONObject.NULL;
        }
    }
}
