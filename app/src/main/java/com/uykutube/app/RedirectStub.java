package com.uykutube.app;

/* Eski WebView yolunda (belge yeniden yazılarak) ana belge 3xx dönünce
   WebResourceResponse yönlendirme döndüremez: tarayıcıyı hedefe gönderen küçük
   bir belge sunulur. Hedef youtube.com ise o da yakalanıp ön script'i alır. */
final class RedirectStub {
    private RedirectStub() {
    }

    /* __firePre işareti: onPageFinished'de inject.js bu belgeye de enjekte
       ediliyor; işaret yoksa sayfayı "ön scriptsiz" sanıp 1,5 sn sonra o an açık
       olan sayfayı (ör. Google girişinin tek kullanımlık adımı) yeniden yüklüyordu.
       quote() "/" kaçışlar → </script> oluşamaz. */
    static String html(String target) {
        return "<!doctype html><script>window.__firePre=1;location.replace("
                + org.json.JSONObject.quote(target) + ")</script>";
    }
}
