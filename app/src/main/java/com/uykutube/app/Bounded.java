package com.uykutube.app;

import java.util.concurrent.Callable;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.FutureTask;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/* Süre sınırlı çağrı: iş ayrı bir iş parçacığında yürür, çağıran en çok ms
   kadar bekler. Süre dolunca onTimeout çağrılır (ör. bağlantıyı kapatıp askıdaki
   okumayı sonlandırmak için) ve TimeoutException fırlatılır; iş bitmese de
   çağıran serbest kalır. İşin kendi hatası olduğu gibi iletilir.
   HttpURLConnection'da toplam süre sınırı yok (DNS sınırsız, bağlanma adres
   başına, okuma parça başına): belge isteği bununla sınırlanır. */
final class Bounded {
    private Bounded() {
    }

    static <T> T call(Callable<T> work, long ms, Runnable onTimeout) throws Exception {
        FutureTask<T> task = new FutureTask<>(work);
        Thread t = new Thread(task, "sinirli-is");
        t.setDaemon(true);
        t.start();
        try {
            return task.get(ms, TimeUnit.MILLISECONDS);
        } catch (ExecutionException e) {
            Throwable c = e.getCause();
            if (c instanceof Exception) throw (Exception) c;
            if (c instanceof Error) throw (Error) c;
            throw e;
        } catch (TimeoutException e) {
            task.cancel(true); // bekleyen/uyuyan işi keser; soket okumasını onTimeout çözer
            try {
                onTimeout.run();
            } catch (RuntimeException ignored) {
            }
            throw e;
        }
    }
}
