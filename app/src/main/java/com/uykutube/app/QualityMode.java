package com.uykutube.app;

/* Ekran kapalıyken / arka planda düşük kalite (144p) kipi kararı.
   - Ekran kapalıyken ya da başka uygulamadayken düşük. Kilit ekranı açıkken
     özgün kaliteye dönülür: YouTube yeni kaliteye ~25-30 sn'de geçtiği için
     kilit açılırken hazır olsun.
   - Düşürme hemen uygulanır. Özgüne dönüş, uygulama önde değilken (kilit
     ekranı) 10 sn bekler: bildirimle birkaç saniye aydınlanıp sönen ekran
     kaliteyi boşuna gidip getiriyordu (günlükte 122 dönüşün 89'u 10 sn içinde
     geri alınmıştı). Uygulama öne gelince bekleme yok. */
final class QualityMode {
    private QualityMode() {
    }

    static final long RESTORE_DELAY_MS = 10_000;

    static boolean wantLow(boolean pref, boolean interactive, boolean appVisible, boolean locked) {
        if (!pref) return false;
        return !interactive || (!appVisible && !locked);
    }

    /** Şimdi geçerli olacak kip. wantStableMs: istenen kipin kaç ms'dir değişmediği. */
    static boolean nextLow(boolean currentLow, boolean wantLow, boolean appVisible, long wantStableMs) {
        if (wantLow || !currentLow) return wantLow;
        return !appVisible && wantStableMs < RESTORE_DELAY_MS;
    }
}
