package com.uykutube.app;

/* Ana belgeyi kendimiz indirirken (ön script için) hangi hatada yeniden
   denenir, ne zaman WebView'in kendi yüklemesine bırakılır.
   - Bağlantı kurulamadı / koptu türü hatalar hızlı döner ve kısa arayla
     yeniden denenir (gece ağ birkaç sn geç geliyor; ağ değişirken soket
     kopuyor). Ön scriptsiz açılan sayfa bütün oturum reklam verisi alır.
   - Zaman aşımı yeniden denenmez: süreyi zaten harcadı.
   - Toplam süre sınırlıdır: belge isteği yanıtsız kalınca WebView'in ağ iş
     parçacığı süresiz bekliyor, ekran boş kalıyordu (20 Kas 04:18). */
final class FetchPolicy {
    private FetchPolicy() {
    }

    /** Belgeyi kendimiz indirmeye ayrılan toplam süre; aşılınca WebView kendi yükler. */
    static final long BUDGET_MS = 12_000;
    static final long RETRY_GAP_MS = 2_000;
    static final int MAX_ATTEMPTS = 3;

    static boolean retryable(Throwable e) {
        if (!(e instanceof java.io.IOException)) return false;
        // zaman aşımı (SocketTimeoutException dahil)
        if (e instanceof java.io.InterruptedIOException) return false;
        if (e instanceof java.net.MalformedURLException || e instanceof java.net.ProtocolException
                || e instanceof javax.net.ssl.SSLPeerUnverifiedException) return false;
        // sertifika doğrulaması (ör. cihaz saati yanlış): beklemekle düzelmez
        Throwable c = e.getCause();
        for (int depth = 0; c != null && depth < 8; depth++, c = c.getCause()) {
            if (c instanceof java.security.GeneralSecurityException) return false;
        }
        return true;
    }

    /** attempt: başarısız olan denemenin sırası (1'den başlar); elapsedMs: ilk denemeden beri geçen süre. */
    static boolean shouldRetry(Throwable e, int attempt, long elapsedMs) {
        return retryable(e) && attempt < MAX_ATTEMPTS && elapsedMs + RETRY_GAP_MS < BUDGET_MS;
    }

    /** Ana belge bu HTTP durumuyla döndüyse sayfa ağ hatası gibi sonra yeniden denenir. */
    static boolean retryHttp(int status) {
        return status >= 500 || status == 429;
    }

    /** Yalnız YouTube sayfaları: Google'ın "olağan dışı trafik" doğrulaması
        (google.com/sorry, 429) uygulama içinde açılır; yeniden denense doğrulamanın
        ortasında sayfa yenilenirdi. host: ana belgenin alan adı. */
    static boolean retryPage(int status, String host) {
        if (host == null) return false;
        String h = host.toLowerCase(java.util.Locale.ROOT);
        return retryHttp(status) && (h.equals("youtube.com") || h.endsWith(".youtube.com"));
    }
}
