package com.uykutube.app;

/* Renderer ölünce yapılan kurtarmanın kararları. */
final class Recovery {
    private Recovery() {
    }

    /* Video en az bu kadar süredir "bitti" durumundaysa sıradakine geçmiyor
       demektir (otomatik oynatma kapalı / liste sonu). Otomatik geçişlerde
       "bitti" günlükte en çok 33 sn sürdü. */
    static final long ENDED_SETTLED_MS = 40_000;

    /** Kurtarmada sayfa duraklatılmış mı açılsın: bitmiş videonun son saniyeleri
        gece yeniden sesli çalmasın (24 Kas 05:42). endedSinceMs: 0 = bitmedi. */
    static boolean openPaused(long endedSinceMs, long nowMs) {
        return endedSinceMs > 0 && nowMs - endedSinceMs >= ENDED_SETTLED_MS;
    }

    /* --- Bekleyen kurtarma (C9) --- */

    /** Hızlı yeniden deneme sayısı (ağ hatası ve yavaş yükleme ortak); sonra seyrek. */
    static final int FAST_RETRIES = 12;
    private static final int[] NET_RETRY_S = {30, 60, 120, 300};
    /** Hızlı denemeler bitince (12 deneme ≈ 49 dk) deneme aralığı. */
    static final int SLOW_RETRY_S = 600;
    /** Bekleyen kurtarma için servis durdurma / dondurma en çok bu kadar ertelenir. */
    static final long KEEP_MAX_MS = 60 * 60_000L;

    /** Ağ hatasından sonraki denemeye kadar beklenecek sn; retries: şimdiye dek yapılan deneme. */
    static int netRetryDelayS(int retries) {
        if (retries >= FAST_RETRIES) return SLOW_RETRY_S;
        return NET_RETRY_S[Math.min(retries, NET_RETRY_S.length - 1)];
    }

    /** Belge gelmezse yüklemenin baştan başlatılacağı süre (ms). */
    static long slowLoadRetryMs(int retries) {
        return retries >= FAST_RETRIES ? SLOW_RETRY_S * 1000L : 45_000L;
    }

    /** Servis durdurma / sayfa dondurma ertelensin mi. pending: bekleyen kurtarma
        (hata sayfası yeniden denenecek, belge bekleniyor, frende bekleyen yükleme);
        hold: duraklatma niyeti (sayfa duraklatılmış açılacak, kullanıcı dönünce de
        yüklenebilir); keepSinceMs: ertelemenin başladığı an. */
    static boolean keepForRecovery(boolean pending, boolean hold, long keepSinceMs, long nowMs) {
        return pending && !hold && nowMs - keepSinceMs < KEEP_MAX_MS;
    }

    /** Bir kurtarma ertelemesi bölümü: ilk "ertelensin mi" sorusuyla başlar, bekleyen
        kurtarma kalmayınca ya da sayfa yüklenince (settled) biter. started / expired
        son ask'ta olanı söyler (günlük satırı için). */
    static final class Keep {
        private long since = 0; // 0 = bölüm yok
        private boolean ended = false;
        boolean started, expired;

        boolean ask(boolean pending, boolean hold, long nowMs) {
            started = false;
            expired = false;
            if (!pending) {
                settled();
                return false;
            }
            boolean keep = keepForRecovery(true, hold, since != 0 ? since : nowMs, nowMs);
            if (keep && since == 0) {
                since = nowMs;
                started = true;
            } else if (!keep && since != 0 && !ended) {
                ended = true;
                expired = true;
            }
            return keep;
        }

        /** Bölüm başlangıcı (elapsedRealtime); 0 = bölüm yok. */
        long sinceMs() {
            return since;
        }

        /** Sayfa yüklendi: kurtarma bitti. Bölüm o an sorulmadan da kapanır; yoksa
            sonraki kesinti bu bölümün başlangıcını devralırdı (10 Ara emülatör). */
        void settled() {
            since = 0;
            ended = false;
        }
    }

    /** Ağ yeteneği değişti: sayfa hata sayfasındaysa (failed) ve ağ internete yeni
        çıktıysa hemen denensin. */
    static boolean retryOnNetwork(boolean wasValidated, boolean validated, boolean failed) {
        return failed && validated && !wasValidated;
    }
}
