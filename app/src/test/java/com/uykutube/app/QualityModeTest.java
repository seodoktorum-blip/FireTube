package com.uykutube.app;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class QualityModeTest {

    // wantLow(ayar, ekranAçık, uygulamaÖnde, kilitli)
    @Test
    public void ekranKapaliykenDusukKaliteIstenir() {
        assertTrue(QualityMode.wantLow(true, false, false, true));
        assertTrue(QualityMode.wantLow(true, false, true, false));
    }

    @Test
    public void uygulamaOndeykenOzgunKalite() {
        assertFalse(QualityMode.wantLow(true, true, true, false));
    }

    @Test
    public void baskaUygulamadaykenDusukKilitEkranindaOzgun() {
        assertTrue(QualityMode.wantLow(true, true, false, false));
        // kilit ekranı açık: kilit açılırken özgün kalite hazır olsun
        assertFalse(QualityMode.wantLow(true, true, false, true));
    }

    @Test
    public void ayarKapaliykenHicDusurulmez() {
        assertFalse(QualityMode.wantLow(false, false, false, true));
        assertFalse(QualityMode.wantLow(false, true, false, false));
    }

    // nextLow(şimdikiKip, istenenKip, uygulamaÖnde, istekKaçMsDirAynı)
    @Test
    public void dusurmeHemenUygulanir() {
        assertTrue(QualityMode.nextLow(false, true, false, 0));
    }

    @Test
    public void uygulamaOneGelinceOzguneHemenDonulur() {
        assertFalse(QualityMode.nextLow(true, false, true, 0));
    }

    // 26 Kas günlüğü: özgün kaliteye 122 dönüşün 89'u 10 sn içinde geri alınmıştı
    // (kilit ekranı bildirimle birkaç saniye aydınlanıp sönüyor)
    @Test
    public void kilitEkranindakiKisaUyanmaKaliteyiOynatmaz() {
        assertTrue(QualityMode.nextLow(true, false, false, 0));
        assertTrue(QualityMode.nextLow(true, false, false, 3_000));
        assertTrue(QualityMode.nextLow(true, false, false, 9_000));
    }

    @Test
    public void kilitEkraniAcikKalirsaOzguneDonulur() {
        assertFalse(QualityMode.nextLow(true, false, false, 10_000));
        assertFalse(QualityMode.nextLow(true, false, false, 60_000));
    }

    @Test
    public void degisiklikYoksaKipAyniKalir() {
        assertFalse(QualityMode.nextLow(false, false, false, 0));
        assertTrue(QualityMode.nextLow(true, true, false, 5_000));
    }
}
