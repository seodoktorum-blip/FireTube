package com.uykutube.app;

/* PlaybackService'in 10 sn'lik durum sorgusu yanıtından (window.__uykuStatus)
   çıkarılan kararlar. Yanıt biçimi:
   "(caliyor|ONIZLEME|DURAKLADI|BITTI) t=Ns/Ns rs=N [REKLAM] [KULLANICI-DURDURDU] sayfa=/…"
   ya da "video-yok" / "yok". */
final class StatusSync {
    private StatusSync() {
    }

    /** Yanıta göre video çalıyor mu; bilinmiyorsa null. Akıştaki sessiz önizleme
        (ONIZLEME) ve betiksiz sayfa ("yok": hata sayfası, Google girişi) çalmıyor sayılır. */
    static Boolean playing(String status) {
        if (status == null) return null;
        if (status.startsWith("caliyor")) return Boolean.TRUE;
        if (status.startsWith("DURAKLADI") || status.startsWith("BITTI") || status.startsWith("ONIZLEME")
                || status.equals("video-yok") || status.equals("yok")) {
            return Boolean.FALSE;
        }
        return null;
    }

    /** Java "çalıyor" sanıyor (videoPlaying) ama yanıt çalmıyor diyor: sayfa
        bildirmedi, Java çalmıyor durumuna geçmeli. Yalnız geçişte: durdurma
        sayacı her yanıtta yeniden kurulsa servis hiç durmazdı. */
    static boolean dropPlaying(String status, boolean stale, boolean javaPlaying) {
        return javaPlaying && !stale && Boolean.FALSE.equals(playing(status));
    }

    /** Yanıtın duraklatma niyetine etkisi: TRUE kur, FALSE kaldır, null dokunma.
        stale: sorgu gönderildikten sonra niyet değişti (yanıt eski durumu anlatıyor). */
    static Boolean hold(String status, boolean stale) {
        if (status == null || stale) return null;
        // sayfa niyeti taşıyor (sayfa kilidi oynatmayı geri duraklatacak): Java'da kaybolduysa kurulur
        if (status.contains("[KULLANICI-DURDURDU]")) return Boolean.TRUE;
        // video çalıyorsa duraklatma niyeti yoktur (kendini düzeltme)
        if (status.startsWith("caliyor")) return Boolean.FALSE;
        return null;
    }
}
