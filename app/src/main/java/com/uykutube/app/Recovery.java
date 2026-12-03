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
}
