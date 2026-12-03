package com.uykutube.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertSame;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import org.junit.Test;

import java.io.IOException;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicBoolean;

public class BoundedTest {

    @Test
    public void zamanindaBitenIsinSonucuDoner() throws Exception {
        assertEquals("belge", Bounded.call(() -> "belge", 2000, () -> fail("süre dolmadı")));
    }

    @Test
    public void isinHatasiOlduguGibiIletilir() throws Exception {
        IOException boom = new IOException("bağlantı koptu");
        try {
            Bounded.call(() -> { throw boom; }, 2000, () -> { });
            fail("hata iletilmeliydi");
        } catch (IOException e) {
            assertSame(boom, e);
        }
    }

    // 20 Kas: belge isteği yanıtsız kalınca çağıran (WebView'in ağ iş parçacığı) süresiz bekliyordu
    @Test
    public void sureDolunaCagiranSerbestKalirVeIptalCalisir() throws Exception {
        CountDownLatch hang = new CountDownLatch(1);
        AtomicBoolean aborted = new AtomicBoolean();
        long t0 = System.nanoTime();
        try {
            Bounded.call(() -> { hang.await(30, TimeUnit.SECONDS); return "geç"; }, 150, () -> aborted.set(true));
            fail("TimeoutException bekleniyordu");
        } catch (TimeoutException expected) {
            long ms = (System.nanoTime() - t0) / 1_000_000;
            assertTrue("süre dolmadan dönmemeli: " + ms + " ms", ms >= 140);
            assertTrue("çağıran askıda kalmamalı: " + ms + " ms", ms < 5000);
            assertTrue("iptal işlevi çağrılmalı", aborted.get());
        } finally {
            hang.countDown();
        }
    }

    // iptal işlevi, kesmeye (interrupt) duyarsız askıdaki işi çözebilmeli:
    // soket okuması kesmeyle bitmez, bağlantıyı kapatmak gerekir
    @Test
    public void iptalAskidakiIsiSonlandirabilir() throws Exception {
        CountDownLatch socket = new CountDownLatch(1);
        CountDownLatch finished = new CountDownLatch(1);
        try {
            Bounded.call(() -> {
                try {
                    long until = System.nanoTime() + TimeUnit.SECONDS.toNanos(30);
                    while (System.nanoTime() < until) {
                        try {
                            if (socket.await(1, TimeUnit.SECONDS)) return "kapandı";
                        } catch (InterruptedException ignored) {
                            // soket okuması gibi: kesme işi sonlandırmaz
                        }
                    }
                    return "zaman doldu";
                } finally {
                    finished.countDown();
                }
            }, 150, socket::countDown);
            fail("TimeoutException bekleniyordu");
        } catch (TimeoutException expected) {
            assertTrue("iptalden sonra iş bitmeli", finished.await(5, TimeUnit.SECONDS));
        }
    }
}
