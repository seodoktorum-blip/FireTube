package com.uykutube.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class StatusSyncTest {
    private static final String PLAYING = "caliyor t=120s/3600s rs=4 sayfa=/watch";
    private static final String PAUSED = "DURAKLADI t=120s/3600s rs=4 sayfa=/watch";
    private static final String USER_PAUSED = "DURAKLADI t=120s/3600s rs=4 [KULLANICI-DURDURDU] sayfa=/watch";

    // --- oynatma durumu (C1) ---

    @Test
    public void oynatmaDurumu() {
        assertEquals(Boolean.TRUE, StatusSync.playing(PLAYING));
        assertEquals(Boolean.TRUE, StatusSync.playing("caliyor t=5s/30s rs=4 [REKLAM] sayfa=/watch"));
        assertEquals(Boolean.FALSE, StatusSync.playing(PAUSED));
        assertEquals(Boolean.FALSE, StatusSync.playing("BITTI t=3600s/3600s rs=4 sayfa=/watch"));
        assertEquals(Boolean.FALSE, StatusSync.playing("video-yok"));
        assertNull(StatusSync.playing(null));
    }

    // akıştaki sessiz önizleme oynatma değildir (servis, ekranı açık tutma, bildirim)
    @Test
    public void onizlemeCalmiyorSayilir() {
        assertEquals(Boolean.FALSE, StatusSync.playing("ONIZLEME t=40s/4539s rs=4 sayfa=/"));
    }

    // betiksiz sayfa (hata sayfası, Google girişi): video yok
    @Test
    public void betiksizSayfaCalmiyorSayilir() {
        assertEquals(Boolean.FALSE, StatusSync.playing("yok"));
    }

    /* 10 Ara: önizleme öğesi "pause" olayı olmadan sıfırlandı; Java "çalıyor"
       sanmaya devam etti, servis 42 dk açık kaldı, ekran açık tutuldu. Durum
       sorgusu çalmıyor deyince Java da çalmıyor durumuna geçer. */
    @Test
    public void sayfaBildirmeseDeCalmiyorDurumunaGecilir() {
        assertTrue(StatusSync.dropPlaying("DURAKLADI t=0s/0s rs=0 sayfa=/", false, true));
        assertTrue(StatusSync.dropPlaying("ONIZLEME t=40s/4539s rs=4 sayfa=/", false, true));
        assertTrue(StatusSync.dropPlaying("video-yok", false, true));
    }

    // durdurma sayacı her geçişte yeniden kurulur: her yanıtta kurulsa servis hiç durmazdı
    @Test
    public void zatenCalmiyorsaDokunulmaz() {
        assertFalse(StatusSync.dropPlaying(PAUSED, false, false));
        assertFalse("çalıyor", StatusSync.dropPlaying(PLAYING, false, true));
        assertFalse("eski yanıt", StatusSync.dropPlaying(PAUSED, true, true));
        assertFalse("bilinmeyen yanıt", StatusSync.dropPlaying(null, false, true));
    }

    // --- duraklatma niyeti (C5) ---

    @Test
    public void caliyorsaNiyetKalkar() {
        assertEquals(Boolean.FALSE, StatusSync.hold(PLAYING, false));
    }

    @Test
    public void niyetsizDuraklamaNiyeteDokunmaz() {
        // reklam arası, ara bellek, yükleme: Java'nın niyeti (ör. kurtarmada "video bitti") korunur
        assertNull(StatusSync.hold(PAUSED, false));
        assertNull(StatusSync.hold("BITTI t=3600s/3600s rs=4 sayfa=/watch", false));
        assertNull(StatusSync.hold("video-yok", false));
        assertNull(StatusSync.hold("yok", false));
        assertNull(StatusSync.hold(null, false));
    }

    /* Zamanlayıcı bir durum tikinde dolunca sorgu duraklatmadan önce kuyruğa
       giriyor: sayfa "caliyor" der, sonra duraklar; yanıt sonra işlenip niyeti
       siliyordu (sonraki yenilemede video sesli başlardı). Sorgudan sonra niyet
       değiştiyse yanıt niyete dokunmaz; tersi de: devam ettirmeden önce çıkmış
       "duraklatıldı" yanıtı niyeti geri kurmamalı. */
    @Test
    public void eskiYanitNiyeteDokunmaz() {
        assertNull(StatusSync.hold(PLAYING, true));
        assertNull(StatusSync.hold(USER_PAUSED, true));
    }

    // sayfa duraklatma niyeti taşıyor ama Java'da kaybolmuş: yeniden kurulur
    @Test
    public void sayfaNiyetTasiyorsaKurulur() {
        assertEquals(Boolean.TRUE, StatusSync.hold(USER_PAUSED, false));
        // sayfa kilidi otomatik oynatmayı geri duraklatmak üzere: niyet sürüyor
        assertEquals(Boolean.TRUE, StatusSync.hold("caliyor t=0s/600s rs=1 [KULLANICI-DURDURDU] sayfa=/watch", false));
    }
}
