package com.uykutube.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class ResumeTest {
    private static final long NOW = 50_000_000L;
    private static final String A = "https://m.youtube.com/watch?v=aaa";
    private static final long MIN = 60_000L;

    private static String playing(String url, long sec, long ageMs, String posUrl) {
        return Resume.url(url, sec, NOW - ageMs, posUrl, false, NOW);
    }

    // --- değişmeyen davranış ---

    @Test
    public void tazeKonumlaKaldigiYerdenSurer() {
        assertEquals(A + "&t=2577s", playing(A, 2580, 10_000, A));
        // diğer parametreler ve parça korunur, eski t= yenisiyle değişir
        assertEquals("https://m.youtube.com/watch?v=aaa&list=PL%201&t=2577s#x",
                playing("https://m.youtube.com/watch?v=aaa&t=100s&list=PL%201#x", 2580, 10_000, A));
    }

    @Test
    public void baskaVideonunKonumuTasinmaz() {
        assertEquals("https://m.youtube.com/watch?v=bbb",
                playing("https://m.youtube.com/watch?v=bbb", 2580, 10_000, A));
    }

    @Test
    public void izlemeSayfasiDisindaAdresDegismez() {
        assertEquals("https://m.youtube.com/", playing("https://m.youtube.com/", 2580, 10_000, A));
        assertEquals("https://m.youtube.com/shorts/aaa?t=5s",
                playing("https://m.youtube.com/shorts/aaa?t=5s", 2580, 10_000, A));
        assertNull(playing(null, 2580, 10_000, A));
    }

    @Test
    public void ilkSaniyelerdeKonumTasinmaz() {
        assertEquals(A, playing(A, 9, 10_000, A));
    }

    @Test
    public void oynarkenAlinanKonumUcDakikadaBayatlar() {
        assertEquals(A, playing(A, 2580, 3 * MIN + 1000, A));
    }

    @Test
    public void baslangicAtilir() {
        assertEquals("https://m.youtube.com/watch?v=aaa&list=L#x",
                Resume.withoutStart("https://m.youtube.com/watch?t=30s&v=aaa&list=L#x"));
        assertEquals(A, Resume.withoutStart(A + "&t=30s"));
        assertEquals("https://m.youtube.com/watch", Resume.withoutStart("https://m.youtube.com/watch?t=30s"));
        assertEquals(A, Resume.withoutStart(A));
    }

    @Test
    public void videoKimligi() {
        assertEquals("aaa", Resume.videoId(A + "&t=5s"));
        assertEquals("aaa", Resume.videoId("https://www.youtube.com/watch?list=L&v=aaa#t"));
        assertNull(Resume.videoId("https://m.youtube.com/watch"));
        assertNull(Resume.videoId("https://m.youtube.com/shorts/aaa"));
        assertNull(Resume.videoId("https://m.youtube.com/watchlater?v=aaa"));
        assertNull(Resume.videoId(null));
    }

    // --- C4 ---

    /* Durum sorgusu duraklatmadan 5 dk sonra kesiliyor: duraklatılmış her
       video 3 dk'lık sınıra takılıyordu. Duraklatılmış videoda konum değişmez. */
    @Test
    public void duraklatilmisVideodaKonumBayatlamaz() {
        assertEquals(A + "&t=5517s", Resume.url(A, 5520, NOW - 60 * MIN, A, true, NOW));
    }

    /* Önceki kurtarmanın adrese bıraktığı t= konum kullanılamayınca da
       taşınıyordu: 92. dk'da duraklatılan video 29:57'den açılıyordu. */
    @Test
    public void kullanilamayanKonumdaEskiBaslangicAtilir() {
        String old = A + "&t=1797s";
        assertEquals("bayat konum", A, playing(old, 5520, 10 * MIN, A));
        assertEquals("ilk saniyeler", A, playing(old, 5, 10_000, A));
        assertEquals("konum yok", A, Resume.url(old, -1, 0, null, false, NOW));
        assertEquals("başka video", A, playing(old, 2580, 10_000, "https://m.youtube.com/watch?v=bbb"));
    }
}
