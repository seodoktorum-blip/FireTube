package com.uykutube.app;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class PageUrlTest {
    private static final String WATCH = "https://m.youtube.com/watch?v=abc";

    @Test
    public void gerceklesenSayfaSaklanir() {
        assertTrue(PageUrl.settled(WATCH, WATCH));
    }

    /* C3: WebView onPageFinished'i gerçekleşmeyen gezinmeler için de çağırıyor
       (iptal edilen yükleme, tarayıcıya verilen dış bağlantı). Görünüm hâlâ
       videodayken gelen başka adres kurtarma adresi olursa gece renderer ölünce
       dış sayfa uygulamanın içinde açılır, video gelmez. */
    @Test
    public void gerceklesmeyenGezinmeSaklanmaz() {
        assertFalse(PageUrl.settled("https://example.com/link", WATCH));
        assertFalse(PageUrl.settled("https://m.youtube.com/", WATCH));
        assertFalse("görünümün adresi yokken", PageUrl.settled(WATCH, null));
    }

    @Test
    public void httpDisiAdresSaklanmaz() {
        assertFalse(PageUrl.settled("about:blank", "about:blank"));
        assertFalse(PageUrl.settled("data:text/html,x", "data:text/html,x"));
        assertFalse(PageUrl.settled(null, null));
    }
}
