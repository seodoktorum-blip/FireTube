package com.uykutube.app;

/* Kurtarmada yeniden yüklenecek adres (lastUrl) hangi bildirimlerden alınır. */
final class PageUrl {
    private PageUrl() {
    }

    /** onPageFinished'e gelen adres kurtarma adresi olarak saklanabilir mi.
        WebView bu bildirimi gerçekleşmeyen gezinmeler için de veriyor (iptal
        edilen yükleme, tarayıcıya verilen dış bağlantı): yalnız görünümün o anki
        adresiyle aynıysa alınır. Gerçekleşen her gezinme ayrıca
        doUpdateVisitedHistory ile de bildiriliyor. */
    static boolean settled(String finishedUrl, String viewUrl) {
        return finishedUrl != null && finishedUrl.startsWith("http") && finishedUrl.equals(viewUrl);
    }
}
