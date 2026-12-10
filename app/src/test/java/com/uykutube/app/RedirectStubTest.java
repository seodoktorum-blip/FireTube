package com.uykutube.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.json.JSONArray;
import org.junit.Test;

public class RedirectStubTest {

    private static String literal(String html) {
        int a = html.indexOf("location.replace(") + "location.replace(".length();
        return html.substring(a, html.lastIndexOf(")</script>"));
    }

    // C2: inject.js ara belgeye de enjekte ediliyor. İşaret yoksa sayfayı "ön
    // scriptsiz" sanıp 1,5 sn sonra o an açık olan sayfayı (ör. Google girişinin
    // tek kullanımlık adımı) yeniden yüklüyordu.
    @Test
    public void araBelgeOnScriptliSayilir() {
        String h = RedirectStub.html("https://accounts.google.com/ServiceLogin?continue=x");
        int mark = h.indexOf("window.__firePre=1;");
        assertTrue("ara belgede ön script işareti yok: " + h, mark >= 0);
        assertTrue("işaret yönlendirmeden önce olmalı", mark < h.indexOf("location.replace("));
    }

    @Test
    public void hedefAynenTasinir() throws Exception {
        String target = "https://m.youtube.com/watch?v=abc&t=5s&q=\"x\\y'z";
        assertEquals(target, new JSONArray("[" + literal(RedirectStub.html(target)) + "]").getString(0));
    }

    // hedef adres betik etiketini kapatıp sayfaya kod sokamamalı
    @Test
    public void hedefBetiktenKacamaz() {
        String h = RedirectStub.html("https://m.youtube.com/</script><script>alert(1)</script>");
        assertEquals(h.indexOf("</script>"), h.lastIndexOf("</script>"));
        assertTrue(h.endsWith(")</script>"));
    }
}
