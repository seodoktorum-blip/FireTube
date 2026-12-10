package com.uykutube.app;

import java.net.URLDecoder;

/* Kurtarmada (renderer öldü, sayfa yeniden yüklenir) video kaldığı saniyeden
   devam etsin: izleme geçmişi kapalıyken video baştan başlıyordu (günlükte
   43. dk → 4. dk). Konum PlaybackService'in 10 sn'lik durum sorgusundan gelir.
   Adres android.net.Uri olmadan işlenir (JVM testi); sorgu parçalarının özgün
   kodlaması korunur. */
final class Resume {
    private Resume() {
    }

    /** Oynarken alınan konum bu kadar süre geçerli. */
    static final long FRESH_MS = 3 * 60_000L;
    /** Videonun ilk saniyelerinde konum taşınmaz. */
    static final long MIN_SEC = 10;

    /** url: yüklenecek adres; posSec / posAtMs / posUrl: son konum, alındığı an ve o anki sayfa;
        posPaused: konum "DURAKLADI" durumundan mı alındı.
        Duraklatılmış videoda konum değişmez, bayatlamaz (durum sorgusu duraklatmadan
        5 dk sonra kesiliyor). Konum kullanılamıyorsa adresteki eski t= de atılır:
        önceki kurtarmanın bıraktığı başlangıç taşınıyordu (92. dk'da duraklatılan
        video 29:57'den açılıyordu). */
    static String url(String url, long posSec, long posAtMs, String posUrl, boolean posPaused, long nowMs) {
        if (url == null) return null;
        String vid = videoId(url);
        if (vid == null) return url;
        boolean usable = posSec >= MIN_SEC && vid.equals(videoId(posUrl))
                && (posPaused || nowMs - posAtMs <= FRESH_MS);
        String base = withoutStart(url);
        return usable ? withParam(base, "t", (posSec - 3) + "s") : base;
    }

    /** Adresteki başlangıç saniyesini (t=) atar. */
    static String withoutStart(String url) {
        return withoutParam(url, "t");
    }

    /** /watch sayfasının video kimliği (v=), başka sayfada null. */
    static String videoId(String url) {
        if (url == null) return null;
        String[] p = split(url);
        if (!"/watch".equals(path(p[0]))) return null;
        String v = param(p[1], "v");
        return v == null || v.isEmpty() ? null : v;
    }

    // [baş (şema + alan + yol), sorgu ('?' olmadan; yoksa null), parça ('#' ile; yoksa "")]
    private static String[] split(String url) {
        int h = url.indexOf('#');
        String frag = h >= 0 ? url.substring(h) : "";
        String rest = h >= 0 ? url.substring(0, h) : url;
        int q = rest.indexOf('?');
        return new String[]{q >= 0 ? rest.substring(0, q) : rest, q >= 0 ? rest.substring(q + 1) : null, frag};
    }

    private static String path(String head) {
        int s = head.indexOf("://");
        if (s < 0) return null;
        int p = head.indexOf('/', s + 3);
        return p < 0 ? "" : head.substring(p);
    }

    private static String key(String pair) {
        int eq = pair.indexOf('=');
        return eq < 0 ? pair : pair.substring(0, eq);
    }

    private static String param(String query, String name) {
        if (query == null) return null;
        for (String pair : query.split("&")) {
            if (!key(pair).equals(name)) continue;
            int eq = pair.indexOf('=');
            String v = eq < 0 ? "" : pair.substring(eq + 1);
            try {
                return URLDecoder.decode(v, "UTF-8");
            } catch (Exception e) {
                return v;
            }
        }
        return null;
    }

    private static String withoutParam(String url, String name) {
        if (url == null) return null;
        String[] p = split(url);
        if (param(p[1], name) == null) return url;
        StringBuilder q = new StringBuilder();
        for (String pair : p[1].split("&")) {
            if (pair.isEmpty() || key(pair).equals(name)) continue;
            if (q.length() > 0) q.append('&');
            q.append(pair);
        }
        return p[0] + (q.length() > 0 ? "?" + q : "") + p[2];
    }

    private static String withParam(String url, String name, String value) {
        String[] p = split(withoutParam(url, name));
        String q = p[1] == null || p[1].isEmpty() ? "" : p[1] + "&";
        return p[0] + "?" + q + name + "=" + value + p[2];
    }
}
