package com.uykutube.app;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

import java.io.IOException;

public class FetchPolicyTest {

    @Test
    public void baglantiKurulamayincaYenidenDenenir() {
        assertTrue(FetchPolicy.retryable(new java.net.UnknownHostException("m.youtube.com")));
        assertTrue(FetchPolicy.retryable(new java.net.ConnectException("failed to connect")));
        assertTrue(FetchPolicy.retryable(new java.net.NoRouteToHostException("No route to host")));
    }

    // 14 Kas 01:33: ağ değişirken gelen hata tek denemede bırakılıyor, sayfa ön scriptsiz açılıyordu
    @Test
    public void baglantiKopuncaYenidenDenenir() {
        assertTrue(FetchPolicy.retryable(new java.net.SocketException("Software caused connection abort")));
        assertTrue(FetchPolicy.retryable(new java.net.SocketException("Connection reset")));
        assertTrue(FetchPolicy.retryable(new javax.net.ssl.SSLException("Read error: Connection reset by peer")));
        assertTrue(FetchPolicy.retryable(new javax.net.ssl.SSLHandshakeException("Connection closed by peer")));
        assertTrue(FetchPolicy.retryable(new IOException("unexpected end of stream")));
    }

    // zaman aşımı süreyi zaten harcadı: yeniden denemek boş ekranı uzatır
    @Test
    public void zamanAsimiYenidenDenenmez() {
        assertFalse(FetchPolicy.retryable(new java.net.SocketTimeoutException("failed to connect after 5000ms")));
        assertFalse(FetchPolicy.retryable(new java.io.InterruptedIOException("timeout")));
    }

    // sertifika hatası (ör. cihaz saati yanlış: TV kutusu) beklemekle düzelmez
    @Test
    public void sertifikaHatasiYenidenDenenmez() {
        javax.net.ssl.SSLHandshakeException chain = new javax.net.ssl.SSLHandshakeException("Chain validation failed");
        chain.initCause(new java.security.cert.CertificateException("Chain validation failed",
                new java.security.cert.CertPathValidatorException("timestamp check failed")));
        assertFalse(FetchPolicy.retryable(chain));
        assertFalse(FetchPolicy.retryable(new javax.net.ssl.SSLPeerUnverifiedException("Hostname not verified")));
    }

    @Test
    public void aglaIlgisizHataYenidenDenenmez() {
        assertFalse(FetchPolicy.retryable(new IllegalStateException("x")));
        assertFalse(FetchPolicy.retryable(new java.net.MalformedURLException("no protocol")));
        assertFalse(FetchPolicy.retryable(null));
    }

    @Test
    public void enCokUcDenemeVeToplamSureIcinde() {
        IOException abort = new java.net.SocketException("Software caused connection abort");
        assertTrue(FetchPolicy.shouldRetry(abort, 1, 300));
        assertTrue(FetchPolicy.shouldRetry(abort, 2, 2600));
        assertFalse("dördüncü deneme yok", FetchPolicy.shouldRetry(abort, 3, 5000));
        // 2 sn bekleyip yeniden bağlanmaya toplam sınırda (12 sn) vakit kalmıyorsa denenmez
        assertFalse(FetchPolicy.shouldRetry(abort, 1, 10_500));
        assertFalse("denenmeyecek hata", FetchPolicy.shouldRetry(new java.net.SocketTimeoutException("t"), 1, 300));
    }

    // Ana belge sunucu hatasıyla dönerse sayfa ağ hatası gibi yeniden denenir;
    // kalıcı durumlar (bulunamadı, yasak) denenmez
    @Test
    public void sunucuHatasindaSayfaYenidenDenenir() {
        assertTrue(FetchPolicy.retryHttp(500));
        assertTrue(FetchPolicy.retryHttp(503));
        assertTrue(FetchPolicy.retryHttp(429));
        assertFalse(FetchPolicy.retryHttp(404));
        assertFalse(FetchPolicy.retryHttp(403));
        assertFalse(FetchPolicy.retryHttp(410));
        assertFalse(FetchPolicy.retryHttp(200));
        assertFalse(FetchPolicy.retryHttp(302));
    }

    @Test
    public void youtubeSayfasiSunucuHatasindaYenidenDenenir() {
        assertTrue(FetchPolicy.retryPage(503, "m.youtube.com"));
        assertTrue(FetchPolicy.retryPage(429, "www.youtube.com"));
        assertTrue(FetchPolicy.retryPage(500, "youtube.com"));
        assertFalse(FetchPolicy.retryPage(404, "m.youtube.com"));
    }

    /* C10: Google "olağan dışı trafik" doğrulaması (google.com/sorry, 429) uygulama
       içinde açılır; 30 sn sonra, sonra 60 sn sonra doğrulamanın ortasında
       yeniden yükleniyordu. Yalnız YouTube sayfaları yeniden denenir. */
    @Test
    public void baskaAlanAdindaYenidenDenenmez() {
        assertFalse(FetchPolicy.retryPage(429, "www.google.com"));
        assertFalse(FetchPolicy.retryPage(503, "accounts.google.com"));
        assertFalse(FetchPolicy.retryPage(503, "notyoutube.com"));
        assertFalse(FetchPolicy.retryPage(503, null));
    }
}
