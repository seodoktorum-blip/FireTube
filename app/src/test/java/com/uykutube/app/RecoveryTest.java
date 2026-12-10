package com.uykutube.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class RecoveryTest {
    private static final long NOW = 5_000_000L;

    @Test
    public void videoBitmediyseKaldigiYerdenSurer() {
        assertFalse(Recovery.openPaused(0, NOW));
    }

    // otomatik geçişte "bitti" durumu kısa sürer (günlükte 33 sn'ye kadar): sıradaki
    // video başlamak üzereyken duraklatılmış açmak çalma listesini durdururdu
    @Test
    public void yeniBitmisseSiradakineGeciyorOlabilir() {
        assertFalse(Recovery.openPaused(NOW - 10_000, NOW));
        assertFalse(Recovery.openPaused(NOW - 39_000, NOW));
    }

    // 24 Kas 05:42: video 66 sn önce bitmişti; kurtarma son 4 saniyeyi sesli yeniden çaldı
    @Test
    public void bitmisDuruyorsaDuraklatilmisAcilir() {
        assertTrue(Recovery.openPaused(NOW - 40_000, NOW));
        assertTrue(Recovery.openPaused(NOW - 66_000, NOW));
        assertTrue(Recovery.openPaused(NOW - 290_000, NOW));
    }

    /* --- C9: kurtarma erken bırakılıyordu --- */

    private static final long MIN = 60_000L;

    @Test
    public void ilkDenemelerGeriCekilerek() {
        assertEquals(30, Recovery.netRetryDelayS(0));
        assertEquals(60, Recovery.netRetryDelayS(1));
        assertEquals(120, Recovery.netRetryDelayS(2));
        assertEquals(300, Recovery.netRetryDelayS(3));
        assertEquals(300, Recovery.netRetryDelayS(11));
        assertEquals(45_000L, Recovery.slowLoadRetryMs(0));
        assertEquals(45_000L, Recovery.slowLoadRetryMs(11));
    }

    /* 12 deneme (~49 dk) bitince yalnız "ağ geldi" bildirimi kurtarıyordu; Wi-Fi
       bağlı kalıp internet gelince o bildirim gelmez, hata sayfası sabaha kadar
       kalıyordu. Sınırdan sonra 10 dk'da bir denenir. */
    @Test
    public void hizliDenemelerBitinceSeyrekDenenir() {
        assertEquals(600, Recovery.netRetryDelayS(12));
        assertEquals(600, Recovery.netRetryDelayS(200));
        assertEquals(10 * MIN, Recovery.slowLoadRetryMs(12));
        assertEquals(10 * MIN, Recovery.slowLoadRetryMs(200));
    }

    /* Kurtarmadan 5 dk sonra video başlamadıysa servis duruyor, sayfa
       donduruluyordu; bekleyen yükleme / ağ denemesi olsa da. Uyku kilidi
       gidince kalan denemeler derin uykuda durur, gelen sayfa donuk WebView'e düşer. */
    @Test
    public void bekleyenKurtarmaVarkenServisTutulur() {
        assertTrue(Recovery.keepForRecovery(true, false, NOW, NOW));
        assertTrue(Recovery.keepForRecovery(true, false, NOW - 30 * MIN, NOW));
    }

    @Test
    public void kurtarmaBeklemiyorsaTutulmaz() {
        assertFalse(Recovery.keepForRecovery(false, false, NOW - MIN, NOW));
    }

    // duraklatılmış sayfa duraklatılmış açılacak: kurtarma kullanıcı dönünce de olur
    @Test
    public void duraklatmaNiyetiVarkenTutulmaz() {
        assertFalse(Recovery.keepForRecovery(true, true, NOW - MIN, NOW));
    }

    // ağ bütün gece gelmezse uyku kilidi sabaha kadar tutulmasın
    @Test
    public void ertelemeBirSaatle() {
        assertTrue(Recovery.keepForRecovery(true, false, NOW - 59 * MIN, NOW));
        assertFalse(Recovery.keepForRecovery(true, false, NOW - 60 * MIN, NOW));
    }

    @Test
    public void ertelemeBolumuIlkSorudaBaslarSureDolunca1KezBiter() {
        Recovery.Keep k = new Recovery.Keep();
        assertTrue(k.ask(true, false, NOW));
        assertTrue("bölüm başladı", k.started);
        assertTrue(k.ask(true, false, NOW + 30 * MIN));
        assertFalse("aynı bölüm", k.started);
        assertFalse(k.ask(true, false, NOW + 60 * MIN));
        assertTrue("süre doldu", k.expired);
        assertFalse(k.ask(true, false, NOW + 61 * MIN));
        assertFalse("bir kez söylenir", k.expired);
    }

    @Test
    public void bekleyenKalmayincaBolumBiter() {
        Recovery.Keep k = new Recovery.Keep();
        k.ask(true, false, NOW);
        assertFalse(k.ask(false, false, NOW + MIN));
        assertTrue("yeni bölüm", k.ask(true, false, NOW + 120 * MIN));
        assertTrue(k.started);
    }

    // 10 Ara emülatör: ilk kurtarma sayfa yüklenince bitmişti ama o an kimse sormadı;
    // ikinci kesinti ilkinin başlangıcını devraldı. Gece ikinci kesintide servis
    // "120 dk'dır bekliyor" diye hemen bırakılırdı.
    @Test
    public void sayfaYuklenincekurtarmaBolumuBiter() {
        Recovery.Keep k = new Recovery.Keep();
        assertTrue(k.ask(true, false, NOW));
        k.settled();
        long later = NOW + 120 * MIN;
        assertTrue("ikinci kesinti de ertelenir", k.ask(true, false, later));
        assertTrue("yeni bölüm başlar", k.started);
    }

    @Test
    public void internetGeriGelinceHataSayfasiHemenDenenir() {
        assertTrue(Recovery.retryOnNetwork(false, true, true));
        assertFalse("hata sayfası yok", Recovery.retryOnNetwork(false, true, false));
        assertFalse("zaten internet vardı", Recovery.retryOnNetwork(true, true, true));
        assertFalse("internet gitti", Recovery.retryOnNetwork(true, false, true));
    }
}
