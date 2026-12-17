require(['magentoStorefrontEvents'], function (magentoStorefrontEvents) {
    if(!magentoStorefrontEvents) return;

    window.magentoStorefrontEvents = magentoStorefrontEvents;
    magentoStorefrontEvents.context.setStorefrontInstance(
        {"storeUrl":"https:\/\/www.highgrovebathrooms.com.au\/","websiteId":1,"websiteCode":"base","storeId":1,"storeCode":"store_group","storeViewId":16,"storeViewCode":"highgrove_bathrooms","websiteName":"Main Website","storeName":"Highgrove Bathrooms","storeViewName":"Highgrove Bathrooms","baseCurrencyCode":"AUD","storeViewCurrencyCode":"AUD","catalogExtensionVersion":"103.4.11","environmentId":"13821834-ac93-40ed-ba89-db88bab3e2fe","environment":"Production","storefrontTemplate":"Luma"}
    );
    magentoStorefrontEvents.context.setMagentoExtension({
        magentoExtensionVersion: "7.7.0",
    });
    magentoStorefrontEvents.context.setDataServicesExtension({
        version: "7.7.0",
    });
    magentoStorefrontEvents.context.setPage({
        pageType: "Default"
    });
    magentoStorefrontEvents.context.setContext("pageExtended", {
        action: "page-view"
    });
    
});