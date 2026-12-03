package com.uykutube.app;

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
}
