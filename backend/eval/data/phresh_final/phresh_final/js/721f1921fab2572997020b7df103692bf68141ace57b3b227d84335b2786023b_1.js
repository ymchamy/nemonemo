window.Mntl = window.Mntl || {};
window.Mntl.csrf = window.Mntl.csrf || window.Mntl.csrfInit('db2829ddc4b71dcbe75bdb00a02138f8', false);window.dataLayer = window.dataLayer || [];
// Configure gtag function globally for consent management
function gtag(){dataLayer.push(arguments);}
// Reusable GTM loading function
function loadGTMScript() {
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;defer=true;j.src='//www.googletagmanager.com/gtm.js?id='+i+dl;j.type="text/javascript";f.parentNode.insertBefore(j,f)})(window,document,'script','dataLayer','GTM-5P3SZGS');
}
// Reusable dataLayer events function
function pushDataLayerEvents() {
window.dataLayer.push({
event: 'ab-proctor',
'abTests-proctor': {
"99-0"
: "useOxygen | useOxygen | use the Oxygenated ad unit format and slot names | 1"
,
"99-1"
: "vanillaJSLazyAdRecipeSC | active | vanillaLazyAd.js enabled | 1"
,
"99-2"
: "alternativeIdPartnersTest | all | All identity partners enabled | 1"
,
"99-3"
: "useFloorSearch | active | Use Floor Search | 1"
,
"99-4"
: "enableUserIdGating | nonCompliant | blocks nonCompliant UserID submodules | 1"
,
"99-5"
: "continuousScrollMobSquareFlexOffset | active | Adds offset to mob-square-fixed-1 ad on CS articles | 1"
,
"99-6"
: "iasRtdAuctionDelay | previousControl | previousControl | 6"
,
"99-7"
: "recipescDesktopAdRefresh | active | active, right rail ads timed refresh active | 1"
,
"99-8"
: "prebidConfigApi | active | Ad Config API is enabled | 1"
,
"99-9"
: "prebidTotalTimeoutBudget | previousControl | previousControl | 7"
,
"99-10"
: "useDynamicVideoSizes | active | active | 1"
,
"99-11"
: "rtbTracking | control | | 0"
,
"99-12"
: "orion | active | Active | 1"
,
"99-13"
: "rtbLibraryLoadTimeout | default | default | 1"
,
"99-14"
: "enableTidForAllBidders | active | active | 1"
,
"99-15"
: "removeAdTiers | active | active | 1"
,
"99-16"
: "amazonTamBidResponseTimeout | previousControl | previousControl | 6"
,
"78"
: "fetchPriority | active | active | 1"
,
"99-18"
: "prebidMetricTracker | active | Active | 1"
}
});
window.dataLayer.push({
envData: {
environment: {
environment: "k8s-prod",
application: "reference",
dataCenter: "us-east-1"
},
server: {
version: "6.20.0",
title: "reference-launcher"
},
client : {
browserUA: navigator.userAgent,
serverUA: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:131.0) Gecko/20100101 Firefox/131.0",
deviceType: "pc",
usStateCode: "CO"
},
mantle: "4.2.150"
}
});
}
// Non-consent-required country: Load GTM normally
// moved from gtm.ftl so we can initialize GTM only onLoad. From https://support.google.com/tagmanager/answer/6103696?hl=en
Mntl.utilities.onLoad(function() {
loadGTMScript();
});
// Push dataLayer events immediately for non-consent countries
pushDataLayerEvents();
(function(fnUtils, CMP) {
const deferLoadTime = 5000;
const readyForThirdPartyTrackingEvent = new CustomEvent('readyForThirdPartyTracking', { bubbles: true });
const readyForThirdPartyTracking = fnUtils.once(function() {
window.dataLayer.push({event: 'readyForThirdPartyTracking'});
window.dispatchEvent(readyForThirdPartyTrackingEvent);
});
const readyForDeferredScriptsEvent = new CustomEvent('readyForDeferredScripts', { bubbles: true });
const readyForDeferredScripts = fnUtils.once(function() {
window.dataLayer.push({event: 'readyForDeferredScripts'});
window.dispatchEvent(readyForDeferredScriptsEvent);
});
const hasTargetingConsentHandler = function() {
const hasConsent = CMP.hasTargetingConsent();
// Load GTM for consent-required countries when consent is granted
if (hasConsent && typeof window.loadGTMAfterConsent === 'function') {
window.loadGTMAfterConsent();
}
if (hasConsent) {
readyForThirdPartyTracking();
}
// Trigger the readyForDeferredScripts if consent is given
// or if the user has closed the banner(AlertBox) which exists for EU
// or if the user optin consent is not required, which applies for non gdpr locations
if (hasConsent || CMP.isAlertBoxClosed() || !CMP.isOptInConsent()) {
readyForDeferredScripts();
}
return hasConsent;
};
const purposeOneConsentHandler = async function() {
const hasPurposeOneConsent = await CMP.hasPurposeOneConsent();
// Load GTM for consent-required countries when consent is granted
if (hasPurposeOneConsent && typeof window.loadGTMAfterConsent === 'function') {
window.loadGTMAfterConsent();
}
if (hasPurposeOneConsent) {
readyForThirdPartyTracking();
}
if (hasPurposeOneConsent || CMP.isAlertBoxClosed()) {
readyForDeferredScripts();
}
return hasPurposeOneConsent;
};
const onRequiredDomEvent = fnUtils.once(function() {
if (!CMP) {
readyForThirdPartyTracking();
readyForDeferredScripts();
return;
}
const handler = CMP.supportsTCData() ? purposeOneConsentHandler : hasTargetingConsentHandler;
if (!CMP.isLoading()) {
handler();
}
CMP.onConsentChange(handler);
});
[
['adRendered', onRequiredDomEvent],
['beforeunload', onRequiredDomEvent],
['load', function() { setTimeout(onRequiredDomEvent, deferLoadTime); }]
].forEach(function(event) {
window.addEventListener(event[0], event[1], { once: true });
});
})(Mntl.fnUtilities || {}, Mntl.CMP);window.dataLayer = window.dataLayer || [];
(function() {
var isContinuousScroll = document.querySelector('.mntl-continuous-scroll');
var pageViewDataAsJSON = {"country":"US","title":"Examples of Polar and Nonpolar Molecules" || document.title || '',"primaryTaxonomyIds":"4122478|4132465|4132464|4133594|4133593","authorId":"7815","viewType":"","documentId":608516,"revenueGroup":"","contentGroup":"Other","templateName":"STRUCTUREDCONTENT","authorNames":"Anne Marie Helmenstine, Ph.D.","templateId":"110","muid":"8b07c27c-7a4d-4994-9796-387fa8a29513","lastEditingAuthorId":"7815","lastEditingUserId":"171095657050856","fullUrl":"https://www.thoughtco.com/examples-of-polar-and-nonpolar-molecules-608516" + location.hash,"experienceType":"single page","entryType":"direct","excludeFromComscore":false,"internalSessionId":"n30fd6f373aa24c308221acf51e0d754705","internalRequestId":"n30fd6f373aa24c308221acf51e0d754705","hid":"","experienceTypeName":"","recircDocIdsFooter":"","euTrafficFlag":false,"isGoogleBot":false,"mantleVersion":"4.2.150","primaryTaxonomyNames":"ThoughtCo|Science, Tech, Math|Science|Chemistry|Basics","description":"Get examples of polar and nonpolar molecules, and learn how to predict whether a molecule will be polar or not."};
var scrolledPageData = {};
var scrolledDocOrdinal;
var scrolledPage;
pageViewDataAsJSON.breakpointName = Mntl.utilities.getW();
pageViewDataAsJSON.bounceExchangeId = 2473;
pageViewDataAsJSON.descriptiveTaxonomy = '32896,32785,11075,22373';
if (isContinuousScroll) {
pageViewDataAsJSON.experienceTypeName = 'continuous';
if (window.dataLayer && window.dataLayer.length) {
//loop through events and collect previous scrolledDocOrdinal and scrolledPage values
scrolledPageData = window.dataLayer.reduce( (acc, curr) => {
if (curr.event == 'unifiedPageview') {
acc.scrolledDocOrdinal = acc.scrolledDocOrdinal ?
acc.scrolledDocOrdinal + 1
: 1;
acc.scrolledPage = acc.scrolledPage ?
acc.scrolledPage + " | " + (curr.documentId).toString()
: (curr.documentId).toString();
}
return acc;
}, {});
}
scrolledPage = scrolledPageData.scrolledPage ? scrolledPageData.scrolledPage + ' | ' + (pageViewDataAsJSON.documentId).toString() : (pageViewDataAsJSON.documentId).toString();
scrolledDocOrdinal = scrolledPageData.scrolledDocOrdinal ? scrolledPageData.scrolledDocOrdinal + 1 : 1;
pageViewDataAsJSON.scrolledPage = scrolledPage;
pageViewDataAsJSON.scrolledDocOrdinal = scrolledDocOrdinal;
}
Mntl.utilities.onLoad(function() {
var recirc = true && document.querySelector('.mntl-recirc-section, .related-article-list, .masonry-list-section, .recirc');
if (true && recirc) {
const docIds = [...recirc.querySelectorAll('.mntl-card, .card')].map(card => 'S-' + card.getAttribute('data-doc-id')).join('|');
pageViewDataAsJSON.recircDocIdsFooter = docIds;
}
Mntl.PageView.init(pageViewDataAsJSON);
});
})();window.Mntl = window.Mntl || {};
Mntl.RTB = Mntl.RTB || {};
Mntl.RTB.setUseConsentManagement(false);
Mntl.RTB.setIpAddress('69.164.145.168')
Mntl.RTB.setUseGDPREnforcement(false);
Mntl.RTB.setBlockNonCompliantUserIds(true);
Mntl.RTB.setUseAmazonNcaHookTest(false);
Mntl.RTB.setUseAmazonNativeAdsTest(false);
Mntl.RTB.setEnableTidForAllBidders(true);
Mntl.RTB.setTaxonomyStampValues({"tax1":"tho_sciences-math","tax2":"tho_science","tax0":"tho_root","tax3":"tho_chemistry","tax4":"tho_chemistry-basics"});
Mntl.RTB.setPrebidBidResponseTimeout(950);
Mntl.RTB.setPrebidUserIdAuctionDelay(500);
Mntl.RTB.setRtbLibraryLoadTimeout(750);
Mntl.RTB.setAmazonTamBidResponseTimeout(1000);
Mntl.RTB.setIasRtdAuctionDelay(200);
Mntl.RTB.Plugins.amazon.amazonConfigs = {"mapTaxValues":{"tax1":"tho_sciences-math","tax2":"tho_science","si_section":"tho_science","tax0":"tho_root","tax3":"tho_chemistry"},"amazonSlotName":false,"mapFBValues":{"billboard2":"287662961980198_287667961979698","billboard6":"287662961980198_287667961979698","adunitid":"mapFBID","billboard5":"287662961980198_287667961979698","billboard4":"287662961980198_287667961979698","billboard3":"287662961980198_287667961979698","leaderboard2":"287662961980198_287667635313064","billboard7":"287662961980198_287667961979698","video":"287662961980198_287667961979698","billboard":"287662961980198_287667961979698","leaderboardac":"287662961980198_287667961979698","leaderboard":"287662961980198_287668258646335","default":"287662961980198_287667961979698","leaderboardfooter2":"287662961980198_287667961979698","native":"287662961980198_287667961979698","leaderboardfooter":"287662961980198_287667635313064"},"amazonSection":"Chemistry"};
Mntl.RTB.Plugins.prebid.setPriceGranularity({"buckets":[{"max":"20","increment":"0.05"},{"max":"70","increment":"1"}]});
Mntl.RTB.initVideoBidders([{ type: 'amazon', id: '3222' }, { type: 'prebid', id: 'true' } ]);
Mntl.RTB.initDisplayAndOutstreamBidders([{ type: "amazon", id: '3222'},{ type: "msg", id: 'true'},{ type: "prebid", id: 'true'},{ type: "liveConnect", id: 'b-01jb'},{ type: "optable", id: 'true'}]);
Mntl.RTB.Plugins.prebid.setConfig({"square-flex":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442672,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482894,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515225","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_square-flex_300x600_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324012","type":"display"}},{"bidder":"ix","params":{"siteId":"830381","type":"display"}}],"square-fixed-replies":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3601290,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34330401,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6389437","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-replies_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561381983","type":"display"}},{"bidder":"ix","params":{"siteId":"1146794","type":"display"}}],"square-fixed-comments":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3546588,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34080851,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6234514","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-comments_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324013","type":"display"}},{"bidder":"ix","params":{"siteId":"1137158","type":"display"}}],"leaderboardfooter-flex":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442654,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482885,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4632121","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboardfooter-flex_970x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324008","type":"display"}},{"bidder":"ix","params":{"siteId":"830371","type":"display"}}],"preroll":[{"bidder":"ttd","params":{"type":"instream","supplySourceId":"dotdash","publisherId":"1"}},{"bidder":"rubicon","params":{"type":"instream","accountId":7499,"siteId":426884,"zoneId":2442674}},{"bidder":"appnexus","params":{"type":"instream","placementId":25482895}},{"bidder":"pubmatic","params":{"type":"instream","publisherId":"158139","adSlot":"4515226"}},{"bidder":"triplelift","params":{"type":"instream","inventoryCode":"ThoughtCo_preroll_pbc2s"}},{"bidder":"openx","params":{"type":"instream","delDomain":"meredith-d.openx.net","unit":"561365587"}},{"bidder":"ix","params":{"type":"instream","siteId":"830386"}}],"leaderboardac":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442662,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482889,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6405120","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboardac_728x90_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324006","type":"display"}},{"bidder":"ix","params":{"siteId":"830377","type":"display"}}],"leaderboard-fixed":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442654,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482885,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515375","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboard-fixed_728x90_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324000","type":"display"}},{"bidder":"ix","params":{"siteId":"830371","type":"display"}}],"native":[{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3700118,"type":"display"}}],"square-fixed":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442664,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482890,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515221","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_square-fixed_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324010","type":"display"}},{"bidder":"ix","params":{"siteId":"830375","type":"display"}}],"square-flex-2":[],"leaderboard-flex":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442662,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482889,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515220","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboard-flex_970x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324003","type":"display"}},{"bidder":"ix","params":{"siteId":"830377","type":"display"}}],"square-flex-1":[],"square-fixed-featured-comments":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3546588,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34080851,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6234514","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-comments_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324013","type":"display"}},{"bidder":"ix","params":{"siteId":"1137158","type":"display"}}]});
Mntl.RTB.Plugins.prebid.setSrc('/cache/eNqlltFu2zAMRX9oQbAA_YBsy4YCC9o12d5liXbZyKJAUU68rx-TdcNeBpjqUxyDR6RJ6V6tizhBvx4p1Ahl3dUUrr8vZZ0ZOgz6ELDI67-VJ4Z366WQi5HOWy84oSAUAyhlm1ycNbhsg8sCvBz2lBJ4uQ-HuQiMJrBAkr1LboBRn46-N9CMAmTPGqCrw4BpMCB93oYD8AT8AwPQcnKABIy-vbnoypOER6ZJE1u4cPeGpOHO3letLwnK_BXTyU5HnOA-iS5hZ7NDbqB0LvA5ErHhoOTavc4i2DOyhP0tZjlSNuUIRUy7tTw7bilPfP-RkjDF5UzFsLFnqgl7bCmxFtBJG3Qt5wSXWj5gsB-CSwulG2S8RrawXDtUTWxBRUITxpgjROylhaYMqalJ_rmmk9HbJoRzJhaD9jJAmC2GAho4wYohqdYCr_R1js6whGs30TG_wTgNTcnyXTAWk_kZicsYjUTBn2BEVHne7zDYiI2N-NeUDNOprDvIz8YPEhyBqnyrUA3HgroXvXt9qY4NFQYaHaYHvc6wOtmRnojk0-1dm_Ifbo5jPP_Lw08wn4ktg_uj-8YReCcwEM9HdqlEZSjtdSmT-8qV7YnHR8dutFagAtepCetkbK7Tld1F92nRiovNTg9z8tY2_b7wa6771Bsuw5X_owt_I3cX8PW68C8m9QpC.js');
Mntl.RTB.Plugins.prebid.setUserIdConfig({"liveIntentPublisherId":"79925"});
Mntl.RTB.setDomain('thoughtco.com');
Mntl.RTB.setUseOptableMockIp(false);
Mntl.RTB.setUseAy(false);
window.MMads = window.MMads || {};
MMads.adConfigAPI = MMads.adConfigAPI || {};
window.MMads.adConfigAPI = { ...MMads.adConfigAPI, ...{"modulesUrl":"\/cache\/eNqlltFu2zAMRX9oQbAA_YBsy4YCC9o12d5liXbZyKJAUU68rx-TdcNeBpjqUxyDR6RJ6V6tizhBvx4p1Ahl3dUUrr8vZZ0ZOgz6ELDI67-VJ4Z366WQi5HOWy84oSAUAyhlm1ycNbhsg8sCvBz2lBJ4uQ-HuQiMJrBAkr1LboBRn46-N9CMAmTPGqCrw4BpMCB93oYD8AT8AwPQcnKABIy-vbnoypOER6ZJE1u4cPeGpOHO3letLwnK_BXTyU5HnOA-iS5hZ7NDbqB0LvA5ErHhoOTavc4i2DOyhP0tZjlSNuUIRUy7tTw7bilPfP-RkjDF5UzFsLFnqgl7bCmxFtBJG3Qt5wSXWj5gsB-CSwulG2S8RrawXDtUTWxBRUITxpgjROylhaYMqalJ_rmmk9HbJoRzJhaD9jJAmC2GAho4wYohqdYCr_R1js6whGs30TG_wTgNTcnyXTAWk_kZicsYjUTBn2BEVHne7zDYiI2N-NeUDNOprDvIz8YPEhyBqnyrUA3HgroXvXt9qY4NFQYaHaYHvc6wOtmRnojk0-1dm_Ifbo5jPP_Lw08wn4ktg_uj-8YReCcwEM9HdqlEZSjtdSmT-8qV7YnHR8dutFagAtepCetkbK7Tld1F92nRiovNTg9z8tY2_b7wa6771Bsuw5X_owt_I3cX8PW68C8m9QpC.js","configs":{"default":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"slots":{"square-fixed-replies":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"square-flex":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"square-fixed-comments":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"leaderboardfooter-flex":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"preroll":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"leaderboardac":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"leaderboard-fixed":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"native":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"square-fixed":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true,"timedRefresh":30000}},"leaderboard-flex":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"square-flex-2":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true,"timedRefresh":30000}},"square-flex-1":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true,"timedRefresh":30000}},"square-fixed-featured-comments":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}}}},"prebidModules":["prebid-core.js","allowActivities.js","atsAnalyticsAdapter.js","connectIdSystem.js","consentManagementTcf.js","criteoIdSystem.js","debugging.js","dfpAdServerVideo.js","genericAnalyticsAdapter.js","iasRtdProvider.js","id5AnalyticsAdapter.js","id5IdSystem.js","identityLinkIdSystem.js","liveIntentIdSystem.js","pairIdSystem.js","priceFloors.js","pubProvidedIdSystem.js","rtdModule.js","s2sTesting.js","sharedIdSystem.js","tcfControl.js","uid2IdSystem.js","unifiedIdSystem.js","userId.js","appnexusBidAdapter.js","ixBidAdapter.js","pubmaticBidAdapter.js","rubiconBidAdapter.js","ttdBidAdapter.js","tripleliftBidAdapter.js","openxBidAdapter.js","chunk-core.js","viewport.js","greedy.js","creative-renderer-display.js","analyticsAdapter.js","cmp.js","consentManagement.js","gptUtils.js","dfpUtils.js","xmlUtils.js","sizeUtils.js","uid1Eids.js","uid2Eids.js","liveIntentId.js","currencyUtils.js","timeoutQueue.js","objectGuard.js","domainOverrideToRootDomain.js","uid2IdSystemShared.js","chunk.js","keywords.js","appnexusUtils.js","categoryTranslationMapping.js","transformParamsUtils.js","ortbConverter.js","pbsExtensions.js","userSyncUtils.js","connectionInfo.js","urlUtils.js"],"prebid":{"square-flex":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442672,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482894,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515225","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_square-flex_300x600_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324012","type":"display"}},{"bidder":"ix","params":{"siteId":"830381","type":"display"}}],"square-fixed-replies":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3601290,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34330401,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6389437","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-replies_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561381983","type":"display"}},{"bidder":"ix","params":{"siteId":"1146794","type":"display"}}],"square-fixed-comments":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3546588,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34080851,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6234514","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-comments_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324013","type":"display"}},{"bidder":"ix","params":{"siteId":"1137158","type":"display"}}],"leaderboardfooter-flex":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442654,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482885,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4632121","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboardfooter-flex_970x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324008","type":"display"}},{"bidder":"ix","params":{"siteId":"830371","type":"display"}}],"preroll":[{"bidder":"ttd","params":{"type":"instream","supplySourceId":"dotdash","publisherId":"1"}},{"bidder":"rubicon","params":{"type":"instream","accountId":7499,"siteId":426884,"zoneId":2442674}},{"bidder":"appnexus","params":{"type":"instream","placementId":25482895}},{"bidder":"pubmatic","params":{"type":"instream","publisherId":"158139","adSlot":"4515226"}},{"bidder":"triplelift","params":{"type":"instream","inventoryCode":"ThoughtCo_preroll_pbc2s"}},{"bidder":"openx","params":{"type":"instream","delDomain":"meredith-d.openx.net","unit":"561365587"}},{"bidder":"ix","params":{"type":"instream","siteId":"830386"}}],"leaderboardac":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442662,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482889,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6405120","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboardac_728x90_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324006","type":"display"}},{"bidder":"ix","params":{"siteId":"830377","type":"display"}}],"leaderboard-fixed":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442654,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482885,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515375","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboard-fixed_728x90_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324000","type":"display"}},{"bidder":"ix","params":{"siteId":"830371","type":"display"}}],"native":[{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3700118,"type":"display"}}],"square-fixed":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442664,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482890,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515221","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_square-fixed_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324010","type":"display"}},{"bidder":"ix","params":{"siteId":"830375","type":"display"}}],"square-flex-2":[],"leaderboard-flex":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442662,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482889,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515220","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboard-flex_970x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324003","type":"display"}},{"bidder":"ix","params":{"siteId":"830377","type":"display"}}],"square-flex-1":[],"square-fixed-featured-comments":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3546588,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34080851,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6234514","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-comments_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324013","type":"display"}},{"bidder":"ix","params":{"siteId":"1137158","type":"display"}}]},"rawConfig":{"slots":{"square-flex-1":{"prebid":[],"refresh":{"timedRefresh":30000}},"square-flex-2":{"prebid":[],"refresh":{"timedRefresh":30000}},"square-fixed":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442664,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482890,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515221","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_square-fixed_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324010","type":"display"}},{"bidder":"ix","params":{"siteId":"830375","type":"display"}}],"refresh":{"timedRefresh":30000}},"native":{"prebid":[{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3700118,"type":"display"}}]},"preroll":{"prebid":[{"bidder":"ttd","params":{"type":"instream","supplySourceId":"dotdash","publisherId":"1"}},{"bidder":"rubicon","params":{"type":"instream","accountId":7499,"siteId":426884,"zoneId":2442674}},{"bidder":"appnexus","params":{"type":"instream","placementId":25482895}},{"bidder":"pubmatic","params":{"type":"instream","publisherId":"158139","adSlot":"4515226"}},{"bidder":"triplelift","params":{"type":"instream","inventoryCode":"ThoughtCo_preroll_pbc2s"}},{"bidder":"openx","params":{"type":"instream","delDomain":"meredith-d.openx.net","unit":"561365587"}},{"bidder":"ix","params":{"type":"instream","siteId":"830386"}}]},"leaderboard-flex":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442662,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482889,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515220","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboard-flex_970x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324003","type":"display"}},{"bidder":"ix","params":{"siteId":"830377","type":"display"}}]},"square-flex":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442672,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482894,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515225","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_square-flex_300x600_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324012","type":"display"}},{"bidder":"ix","params":{"siteId":"830381","type":"display"}}]},"leaderboard-fixed":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442654,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482885,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515375","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboard-fixed_728x90_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324000","type":"display"}},{"bidder":"ix","params":{"siteId":"830371","type":"display"}}]},"leaderboardac":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442662,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482889,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6405120","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboardac_728x90_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324006","type":"display"}},{"bidder":"ix","params":{"siteId":"830377","type":"display"}}]},"leaderboardfooter-flex":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442654,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482885,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4632121","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboardfooter-flex_970x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324008","type":"display"}},{"bidder":"ix","params":{"siteId":"830371","type":"display"}}]},"square-fixed-comments":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3546588,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34080851,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6234514","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-comments_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324013","type":"display"}},{"bidder":"ix","params":{"siteId":"1137158","type":"display"}}]},"square-fixed-featured-comments":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3546588,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34080851,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6234514","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-comments_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324013","type":"display"}},{"bidder":"ix","params":{"siteId":"1137158","type":"display"}}]},"square-fixed-replies":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3601290,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34330401,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6389437","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-replies_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561381983","type":"display"}},{"bidder":"ix","params":{"siteId":"1146794","type":"display"}}]}},"default":{"prebid":[],"prebidModules":["prebid-core.js","allowActivities.js","atsAnalyticsAdapter.js","connectIdSystem.js","consentManagementTcf.js","criteoIdSystem.js","debugging.js","dfpAdServerVideo.js","genericAnalyticsAdapter.js","iasRtdProvider.js","id5AnalyticsAdapter.js","id5IdSystem.js","identityLinkIdSystem.js","liveIntentIdSystem.js","pairIdSystem.js","priceFloors.js","pubProvidedIdSystem.js","rtdModule.js","s2sTesting.js","sharedIdSystem.js","tcfControl.js","uid2IdSystem.js","unifiedIdSystem.js","userId.js","appnexusBidAdapter.js","ixBidAdapter.js","pubmaticBidAdapter.js","rubiconBidAdapter.js","ttdBidAdapter.js","tripleliftBidAdapter.js","openxBidAdapter.js"],"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"ab":[]}} };window.MMads = window.MMads || {};
MMads.adConfigAPI = MMads.adConfigAPI || {};
window.MMads.adConfigAPI = { ...MMads.adConfigAPI, ...{"modulesUrl":"\/cache\/eNqlltFu2zAMRX9oQbAA_YBsy4YCC9o12d5liXbZyKJAUU68rx-TdcNeBpjqUxyDR6RJ6V6tizhBvx4p1Ahl3dUUrr8vZZ0ZOgz6ELDI67-VJ4Z366WQi5HOWy84oSAUAyhlm1ycNbhsg8sCvBz2lBJ4uQ-HuQiMJrBAkr1LboBRn46-N9CMAmTPGqCrw4BpMCB93oYD8AT8AwPQcnKABIy-vbnoypOER6ZJE1u4cPeGpOHO3letLwnK_BXTyU5HnOA-iS5hZ7NDbqB0LvA5ErHhoOTavc4i2DOyhP0tZjlSNuUIRUy7tTw7bilPfP-RkjDF5UzFsLFnqgl7bCmxFtBJG3Qt5wSXWj5gsB-CSwulG2S8RrawXDtUTWxBRUITxpgjROylhaYMqalJ_rmmk9HbJoRzJhaD9jJAmC2GAho4wYohqdYCr_R1js6whGs30TG_wTgNTcnyXTAWk_kZicsYjUTBn2BEVHne7zDYiI2N-NeUDNOprDvIz8YPEhyBqnyrUA3HgroXvXt9qY4NFQYaHaYHvc6wOtmRnojk0-1dm_Ifbo5jPP_Lw08wn4ktg_uj-8YReCcwEM9HdqlEZSjtdSmT-8qV7YnHR8dutFagAtepCetkbK7Tld1F92nRiovNTg9z8tY2_b7wa6771Bsuw5X_owt_I3cX8PW68C8m9QpC.js","configs":{"default":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"slots":{"square-fixed-replies":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"square-flex":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"square-fixed-comments":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"leaderboardfooter-flex":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"preroll":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"leaderboardac":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"leaderboard-fixed":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"native":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"square-fixed":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true,"timedRefresh":30000}},"leaderboard-flex":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"square-flex-2":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true,"timedRefresh":30000}},"square-flex-1":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true,"timedRefresh":30000}},"square-fixed-featured-comments":{"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}}}},"prebidModules":["prebid-core.js","allowActivities.js","atsAnalyticsAdapter.js","connectIdSystem.js","consentManagementTcf.js","criteoIdSystem.js","debugging.js","dfpAdServerVideo.js","genericAnalyticsAdapter.js","iasRtdProvider.js","id5AnalyticsAdapter.js","id5IdSystem.js","identityLinkIdSystem.js","liveIntentIdSystem.js","pairIdSystem.js","priceFloors.js","pubProvidedIdSystem.js","rtdModule.js","s2sTesting.js","sharedIdSystem.js","tcfControl.js","uid2IdSystem.js","unifiedIdSystem.js","userId.js","appnexusBidAdapter.js","ixBidAdapter.js","pubmaticBidAdapter.js","rubiconBidAdapter.js","ttdBidAdapter.js","tripleliftBidAdapter.js","openxBidAdapter.js","chunk-core.js","viewport.js","greedy.js","creative-renderer-display.js","analyticsAdapter.js","cmp.js","consentManagement.js","gptUtils.js","dfpUtils.js","xmlUtils.js","sizeUtils.js","uid1Eids.js","uid2Eids.js","liveIntentId.js","currencyUtils.js","timeoutQueue.js","objectGuard.js","domainOverrideToRootDomain.js","uid2IdSystemShared.js","chunk.js","keywords.js","appnexusUtils.js","categoryTranslationMapping.js","transformParamsUtils.js","ortbConverter.js","pbsExtensions.js","userSyncUtils.js","connectionInfo.js","urlUtils.js"],"prebid":{"square-flex":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442672,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482894,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515225","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_square-flex_300x600_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324012","type":"display"}},{"bidder":"ix","params":{"siteId":"830381","type":"display"}}],"square-fixed-replies":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3601290,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34330401,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6389437","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-replies_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561381983","type":"display"}},{"bidder":"ix","params":{"siteId":"1146794","type":"display"}}],"square-fixed-comments":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3546588,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34080851,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6234514","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-comments_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324013","type":"display"}},{"bidder":"ix","params":{"siteId":"1137158","type":"display"}}],"leaderboardfooter-flex":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442654,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482885,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4632121","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboardfooter-flex_970x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324008","type":"display"}},{"bidder":"ix","params":{"siteId":"830371","type":"display"}}],"preroll":[{"bidder":"ttd","params":{"type":"instream","supplySourceId":"dotdash","publisherId":"1"}},{"bidder":"rubicon","params":{"type":"instream","accountId":7499,"siteId":426884,"zoneId":2442674}},{"bidder":"appnexus","params":{"type":"instream","placementId":25482895}},{"bidder":"pubmatic","params":{"type":"instream","publisherId":"158139","adSlot":"4515226"}},{"bidder":"triplelift","params":{"type":"instream","inventoryCode":"ThoughtCo_preroll_pbc2s"}},{"bidder":"openx","params":{"type":"instream","delDomain":"meredith-d.openx.net","unit":"561365587"}},{"bidder":"ix","params":{"type":"instream","siteId":"830386"}}],"leaderboardac":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442662,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482889,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6405120","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboardac_728x90_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324006","type":"display"}},{"bidder":"ix","params":{"siteId":"830377","type":"display"}}],"leaderboard-fixed":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442654,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482885,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515375","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboard-fixed_728x90_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324000","type":"display"}},{"bidder":"ix","params":{"siteId":"830371","type":"display"}}],"native":[{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3700118,"type":"display"}}],"square-fixed":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442664,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482890,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515221","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_square-fixed_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324010","type":"display"}},{"bidder":"ix","params":{"siteId":"830375","type":"display"}}],"square-flex-2":[],"leaderboard-flex":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442662,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482889,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515220","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboard-flex_970x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324003","type":"display"}},{"bidder":"ix","params":{"siteId":"830377","type":"display"}}],"square-flex-1":[],"square-fixed-featured-comments":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3546588,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34080851,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6234514","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-comments_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324013","type":"display"}},{"bidder":"ix","params":{"siteId":"1137158","type":"display"}}]},"rawConfig":{"slots":{"square-flex-1":{"prebid":[],"refresh":{"timedRefresh":30000}},"square-flex-2":{"prebid":[],"refresh":{"timedRefresh":30000}},"square-fixed":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442664,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482890,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515221","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_square-fixed_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324010","type":"display"}},{"bidder":"ix","params":{"siteId":"830375","type":"display"}}],"refresh":{"timedRefresh":30000}},"native":{"prebid":[{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3700118,"type":"display"}}]},"preroll":{"prebid":[{"bidder":"ttd","params":{"type":"instream","supplySourceId":"dotdash","publisherId":"1"}},{"bidder":"rubicon","params":{"type":"instream","accountId":7499,"siteId":426884,"zoneId":2442674}},{"bidder":"appnexus","params":{"type":"instream","placementId":25482895}},{"bidder":"pubmatic","params":{"type":"instream","publisherId":"158139","adSlot":"4515226"}},{"bidder":"triplelift","params":{"type":"instream","inventoryCode":"ThoughtCo_preroll_pbc2s"}},{"bidder":"openx","params":{"type":"instream","delDomain":"meredith-d.openx.net","unit":"561365587"}},{"bidder":"ix","params":{"type":"instream","siteId":"830386"}}]},"leaderboard-flex":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442662,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482889,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515220","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboard-flex_970x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324003","type":"display"}},{"bidder":"ix","params":{"siteId":"830377","type":"display"}}]},"square-flex":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442672,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482894,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515225","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_square-flex_300x600_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324012","type":"display"}},{"bidder":"ix","params":{"siteId":"830381","type":"display"}}]},"leaderboard-fixed":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442654,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482885,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4515375","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboard-fixed_728x90_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324000","type":"display"}},{"bidder":"ix","params":{"siteId":"830371","type":"display"}}]},"leaderboardac":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442662,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482889,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6405120","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboardac_728x90_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324006","type":"display"}},{"bidder":"ix","params":{"siteId":"830377","type":"display"}}]},"leaderboardfooter-flex":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":2442654,"type":"display"}},{"bidder":"appnexus","params":{"placementId":25482885,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"4632121","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"ThoughtCo_leaderboardfooter-flex_970x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324008","type":"display"}},{"bidder":"ix","params":{"siteId":"830371","type":"display"}}]},"square-fixed-comments":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3546588,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34080851,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6234514","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-comments_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324013","type":"display"}},{"bidder":"ix","params":{"siteId":"1137158","type":"display"}}]},"square-fixed-featured-comments":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3546588,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34080851,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6234514","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-comments_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561324013","type":"display"}},{"bidder":"ix","params":{"siteId":"1137158","type":"display"}}]},"square-fixed-replies":{"prebid":[{"bidder":"ttd","params":{"supplySourceId":"dotdash","publisherId":"1","type":"display"}},{"bidder":"rubicon","params":{"accountId":7499,"siteId":426884,"zoneId":3601290,"type":"display"}},{"bidder":"appnexus","params":{"placementId":34330401,"type":"display"}},{"bidder":"pubmatic","params":{"publisherId":"158139","adSlot":"6389437","type":"display"}},{"bidder":"triplelift","params":{"inventoryCode":"thoughtco_square-fixed-replies_300x250_pbc2s","type":"display"}},{"bidder":"openx","params":{"delDomain":"meredith-d.openx.net","unit":"561381983","type":"display"}},{"bidder":"ix","params":{"siteId":"1146794","type":"display"}}]}},"default":{"prebid":[],"prebidModules":["prebid-core.js","allowActivities.js","atsAnalyticsAdapter.js","connectIdSystem.js","consentManagementTcf.js","criteoIdSystem.js","debugging.js","dfpAdServerVideo.js","genericAnalyticsAdapter.js","iasRtdProvider.js","id5AnalyticsAdapter.js","id5IdSystem.js","identityLinkIdSystem.js","liveIntentIdSystem.js","pairIdSystem.js","priceFloors.js","pubProvidedIdSystem.js","rtdModule.js","s2sTesting.js","sharedIdSystem.js","tcfControl.js","uid2IdSystem.js","unifiedIdSystem.js","userId.js","appnexusBidAdapter.js","ixBidAdapter.js","pubmaticBidAdapter.js","rubiconBidAdapter.js","ttdBidAdapter.js","tripleliftBidAdapter.js","openxBidAdapter.js"],"lazyOffset":200,"lazy":{"lazyOffset":200},"refresh":{"timedRefresh":0,"timeoutRefreshOnceOnly":false,"fiftyPercentAdRefresh":true}},"ab":[]}} };(function() {
Mntl.utilities.onLoad(function() {
const geolocationResponse = {};
const externalJS = {
src: '\//cdn.cookielaw.org/scripttemplates/otSDKStub.js',
'data-domain-script': 'c670f0ce-5291-4483-93d8-a0281e94449a',
'data-ignore-ga': true,
'data-language': 'en',
async: true,
charset: 'UTF-8',
onerror: 'Mntl.CMP.onError()',
id: 'onetrust-script'
};
geolocationResponse.stateCode = 'CO';
geolocationResponse.countryCode = 'US';
geolocationResponse.regionCode = 'US';
if (Object.keys(geolocationResponse).length) {
window.OneTrust = window.OneTrust || {};
window.OneTrust.geolocationResponse = geolocationResponse;
}
const preferenceCenterTrigger = document.querySelector('.ot-pref-trigger');
preferenceCenterTrigger.addEventListener('click', (e) => {
e.preventDefault();
Mntl.utilities.loadExternalJS(
externalJS
, () => {
Mntl.CMP.onSdkLoaded(() => {
OneTrust.ToggleInfoDisplay();
})
});
},
{ once: true });
});
Mntl.CMP.init({
isConsentRequired: true,
oneTrustTemplateName: 'ccpa',
showConsentBanner: false,
isGpcApplicableRequest: true,
isTcfEnabled: true,
scriptTimeout: 3000
});
})();
window.MMads = window.MMads || {};
window.MMads.isLazyEnabled = false;
window.MMads = window.MMads || {};
MMads.auctionFloors = MMads.auctionFloors || {};
window.MMads.auctionFloors.setFloorConfig({"billboard2":{"id":"1e7ebb2a2add47758b4ec623cd453b2e","floor":"25"},"other":{"id":"706c020c2d1e4e48b5b377e9943f4409","floor":"50"},"billboard6":{"id":"fd2826cc75de45a0ae70a2a6d97120f6","floor":"25"},"billboard5":{"id":"980c0da7d4704fe790fc916c14f6ceed","floor":"25"},"billboard4":{"id":"2f716dd8a8cb445bbb846052fd9a9e45","floor":"25"},"billboard3":{"id":"420afaa2e0cd4a0a9dd5d811277439cf","floor":"25"},"billboard8":{"id":"64557fc20a194161b9f4db79dfa79c87","floor":"25"},"billboardfooter2":{"id":"194f7e2dfe5b4f3aa153405abe5ba286","floor":"50"},"broadmatch":{"id":"e02e8467e5c04361beba330ec68d011e","floor":"125"},"billboard7":{"id":"f66f1660a1184a419f6652613b73fd95","floor":"25"},"leaderboardac":{"id":"4e61134813044abf81abccc02d17e75f","floor":"240"},"leaderboard-fixed":{"id":"a7eec5eeea0d49538ff7fccd02213f8e","floor":"180"},"billboardfooter":{"id":"22ce1b0ed83e4a97a14132c3f279dce3","floor":"190"},"leaderboardfooter2":{"id":"c279c87441194f3b99fa036c1a0cd01c","floor":"205"},"leaderboard-flex-1":{"id":"bec74fe6e8d84acda569f4bebb0d848d","floor":"60"},"leaderboard-flex-2":{"id":"f4ba31d695064f088243cac4444543aa","floor":"10"},"square-flex-2":{"id":"dc08d745a1ea42c0bbadc2fd8e4f4f62","floor":"95"},"square-flex-1":{"id":"ec6d4eaa309945e58aee991f474d8b40","floor":"70"},"adhesive":{"id":"182e94fe912c4215b33495dbb508f59f","floor":"185"},"square-fixed-4":{"id":"19bd13aa97994428b94de52ed07612b9","floor":"90"},"square-fixed-3":{"id":"ca0477bc80d44f4d95b1fd9f474d2139","floor":"85"},"square-fixed-2":{"id":"32f3cea37b33498e9c2c445aa15fa6e8","floor":"120"},"leaderboard-fixed-1":{"id":"9eec27d057e74a20860e838934738708","floor":"25"},"square-fixed-1":{"id":"61026d22fc6b41c6b483f108ab77bfa3","floor":"125"},"square-fixed-8":{"id":"43a77f65d01a4feb8ba88b66e03633a5","floor":"115"},"mob-square-fixed-8":{"id":"c082be4c662840d0b23da0f28a68875a","floor":"180"},"square-fixed-7":{"id":"ee1768afcdcd471096d34cdc75b27d7e","floor":"105"},"mob-square-fixed-9":{"id":"a019c483b69345f0ab953c2797855ba8","floor":"180"},"square-fixed-6":{"id":"d33bf9cfe9ba4efa8c4ca1f217411f41","floor":"95"},"leaderboardfooter-flex-2":{"id":"198551345fe8497194677461ddef5b5f","floor":"30"},"leaderboard-fixed-5":{"id":"b0273dd38aa740afb31c6cb1bd334aeb","floor":"180"},"square-fixed-5":{"id":"e286c8e26cab4b06936cb4025052dac6","floor":"95"},"leaderboardfooter-flex-1":{"id":"a9b4b554613448c89aea50b27d7ca2f1","floor":"40"},"leaderboard-fixed-6":{"id":"6736d192c18743a8ac8ef75fa3eee252","floor":"180"},"billboard":{"id":"844192aae5aa4241a2dcef979f18f8d5","floor":"25"},"leaderboard":{"id":"73f207adf86343389c168ea1ddc94c48","floor":"160"},"inline":{"id":"304290e243c04d529dc3d31b0757b94b","floor":"5"},"square-fixed":{"id":"32c5c498511a4417be5061ba040bdf9e","floor":"5"},"leaderboardfooter":{"id":"fa7fb511156f462d80688721a7c91655","floor":"120"},"dynamic-inline":{"id":"286c18313ad54e67b99d361796607a7d","floor":"280"},"square-fixed-9":{"id":"893996a1c7a2487eab2d43b62293282b","floor":"70"},"mob-adhesive-banner-fixed":{"id":"e0b9e1121bad49dd8a49b5a451c289b3","floor":"60"},"billboard11":{"id":"b5d69fb001a647a2ba73f4cb73e4a7ed","floor":"25"},"primary":{"id":"a549e598830b40debe8795459e7cf29c","floor":"5"}});
(function(){
const mantleDependencies = {
}
;
const pageTargeting = {
customSeries: ''
,abtest: 'all_ids'
,tax0: 'tho'
,custom: ''
,sweepId: ''
,rid: 'n30fd6f373aa24c308221acf51e0d754705'
,sid: 'n30fd6f373aa24c308221acf51e0d754705'
}
;
const baseSlotTargeting = {
gtemplate: 'article'
,leaid: '7815'
,revenueGroup: ''
,docId: '608516'
,viewtype: ''
,type: 'article'
,tax1: 'tho_sciences-math'
,tax2: 'tho_science'
,t: '110'
,au: '7815'
,tier: 'L'
,jny: '0'
,leuid: '171095657050856'
,sbj: ''
,id: '608516'
,aid: '31554e0d540a3f4159036658'
,tax3: 'tho_chemistry'
,jnyroot: ''
,tax4: 'tho_chemistry-basics'
}
;
pageTargeting.mtax = ['32785','11075','22373'];
pageTargeting.w = Mntl.utilities.getW();
// initialSlots array is no longer used - ads are now populated via window.MMads.initialAds
const initialSlots = [];
initialSlots.push({
config: {
id: 'leaderboard-flex-1',
sizes: [[728, 90], [970,90], [970, 250]],
type: 'leaderboard',
rtb: true,
timedRefresh: 0,
waitForThirdParty: false
},
targeting: Mntl.fnUtilities.deepExtend({}, {
pos: 'atf',
priority: 1
})
});
initialSlots.push({
config: {
id: 'square-flex-1',
sizes: [[300, 250],[300, 600],[300, 1050],[160, 600]],
type: 'square',
rtb: true,
timedRefresh: 0,
waitForThirdParty: false
},
targeting: Mntl.fnUtilities.deepExtend({}, {
pos: 'atf',
priority: 2
})
});
const testIds = Mntl.GPT.getTestIds();
pageTargeting.ab = testIds;
pageTargeting.bts = testIds;
Mntl.utilities.onLoad(function() {
Mntl.utilities.loadExternalJS({
src: '//securepubads.g.doubleclick.net/tag/js/gpt.js',
});
});
const options = {
domain: 'www.thoughtco.com',
templateName: 'structuredcontent',
isMobile: false,
isTablet: false,
isDesktop: true,
dfpId: '3865',
publisherProvidedId: '8b07c27c-7a4d-4994-9796-387fa8a29513',
singleRequest: false,
useLmdFormat: true,
useOxygen: true,
useInfiniteRightRail: true,
useUpdatedSlots: false,
loadAdsAboveViewport: false,
waitForNextFramePaint: false,
revenueGroupAllowList: '',
lmdSiteCode: 'hlt',
pageTargeting,
baseSlotTargeting,
geo: {
isInEurope: false,
isInUsa: true
},
initialSlots,
auctionFloors: {"billboard2":{"id":"1e7ebb2a2add47758b4ec623cd453b2e","floor":"25"},"other":{"id":"706c020c2d1e4e48b5b377e9943f4409","floor":"50"},"billboard6":{"id":"fd2826cc75de45a0ae70a2a6d97120f6","floor":"25"},"billboard5":{"id":"980c0da7d4704fe790fc916c14f6ceed","floor":"25"},"billboard4":{"id":"2f716dd8a8cb445bbb846052fd9a9e45","floor":"25"},"billboard3":{"id":"420afaa2e0cd4a0a9dd5d811277439cf","floor":"25"},"billboard8":{"id":"64557fc20a194161b9f4db79dfa79c87","floor":"25"},"billboardfooter2":{"id":"194f7e2dfe5b4f3aa153405abe5ba286","floor":"50"},"broadmatch":{"id":"e02e8467e5c04361beba330ec68d011e","floor":"125"},"billboard7":{"id":"f66f1660a1184a419f6652613b73fd95","floor":"25"},"leaderboardac":{"id":"4e61134813044abf81abccc02d17e75f","floor":"240"},"leaderboard-fixed":{"id":"a7eec5eeea0d49538ff7fccd02213f8e","floor":"180"},"billboardfooter":{"id":"22ce1b0ed83e4a97a14132c3f279dce3","floor":"190"},"leaderboardfooter2":{"id":"c279c87441194f3b99fa036c1a0cd01c","floor":"205"},"leaderboard-flex-1":{"id":"bec74fe6e8d84acda569f4bebb0d848d","floor":"60"},"leaderboard-flex-2":{"id":"f4ba31d695064f088243cac4444543aa","floor":"10"},"square-flex-2":{"id":"dc08d745a1ea42c0bbadc2fd8e4f4f62","floor":"95"},"square-flex-1":{"id":"ec6d4eaa309945e58aee991f474d8b40","floor":"70"},"adhesive":{"id":"182e94fe912c4215b33495dbb508f59f","floor":"185"},"square-fixed-4":{"id":"19bd13aa97994428b94de52ed07612b9","floor":"90"},"square-fixed-3":{"id":"ca0477bc80d44f4d95b1fd9f474d2139","floor":"85"},"square-fixed-2":{"id":"32f3cea37b33498e9c2c445aa15fa6e8","floor":"120"},"leaderboard-fixed-1":{"id":"9eec27d057e74a20860e838934738708","floor":"25"},"square-fixed-1":{"id":"61026d22fc6b41c6b483f108ab77bfa3","floor":"125"},"square-fixed-8":{"id":"43a77f65d01a4feb8ba88b66e03633a5","floor":"115"},"mob-square-fixed-8":{"id":"c082be4c662840d0b23da0f28a68875a","floor":"180"},"square-fixed-7":{"id":"ee1768afcdcd471096d34cdc75b27d7e","floor":"105"},"mob-square-fixed-9":{"id":"a019c483b69345f0ab953c2797855ba8","floor":"180"},"square-fixed-6":{"id":"d33bf9cfe9ba4efa8c4ca1f217411f41","floor":"95"},"leaderboardfooter-flex-2":{"id":"198551345fe8497194677461ddef5b5f","floor":"30"},"leaderboard-fixed-5":{"id":"b0273dd38aa740afb31c6cb1bd334aeb","floor":"180"},"square-fixed-5":{"id":"e286c8e26cab4b06936cb4025052dac6","floor":"95"},"leaderboardfooter-flex-1":{"id":"a9b4b554613448c89aea50b27d7ca2f1","floor":"40"},"leaderboard-fixed-6":{"id":"6736d192c18743a8ac8ef75fa3eee252","floor":"180"},"billboard":{"id":"844192aae5aa4241a2dcef979f18f8d5","floor":"25"},"leaderboard":{"id":"73f207adf86343389c168ea1ddc94c48","floor":"160"},"inline":{"id":"304290e243c04d529dc3d31b0757b94b","floor":"5"},"square-fixed":{"id":"32c5c498511a4417be5061ba040bdf9e","floor":"5"},"leaderboardfooter":{"id":"fa7fb511156f462d80688721a7c91655","floor":"120"},"dynamic-inline":{"id":"286c18313ad54e67b99d361796607a7d","floor":"280"},"square-fixed-9":{"id":"893996a1c7a2487eab2d43b62293282b","floor":"70"},"mob-adhesive-banner-fixed":{"id":"e0b9e1121bad49dd8a49b5a451c289b3","floor":"60"},"billboard11":{"id":"b5d69fb001a647a2ba73f4cb73e4a7ed","floor":"25"},"primary":{"id":"a549e598830b40debe8795459e7cf29c","floor":"5"}},
utils: {
generateSlotId: Ref.GPT.generateSlotId,
buildGptUrl: Ref.GPT.buildGptUrl
},
displayOnScroll: false,
displayOnConsent: true,
adsToCollapse: ['leaderboard*','square*'],
refreshConfig: {
'square-fixed-replies': {
timedRefresh: 0,
userClickRefreshSelector: "",
timeoutRefreshOnceOnly: false,
fiftyPercentAdRefresh: true,
sizeOverrides: null
},
'square-flex': {
timedRefresh: 0,
userClickRefreshSelector: "",
timeoutRefreshOnceOnly: false,
fiftyPercentAdRefresh: true,
sizeOverrides: null
},
'square-fixed-comments': {
timedRefresh: 0,
userClickRefreshSelector: "",
timeoutRefreshOnceOnly: false,
fiftyPercentAdRefresh: true,
sizeOverrides: null
},
'leaderboardfooter-flex': {
timedRefresh: 0,
userClickRefreshSelector: "",
timeoutRefreshOnceOnly: false,
fiftyPercentAdRefresh: true,
sizeOverrides: null
},
'preroll': {
timedRefresh: 0,
userClickRefreshSelector: "",
timeoutRefreshOnceOnly: false,
fiftyPercentAdRefresh: true,
sizeOverrides: null
},
'leaderboardac': {
timedRefresh: 0,
userClickRefreshSelector: "",
timeoutRefreshOnceOnly: false,
fiftyPercentAdRefresh: true,
sizeOverrides: null
},
'leaderboard-fixed': {
timedRefresh: 0,
userClickRefreshSelector: "",
timeoutRefreshOnceOnly: false,
fiftyPercentAdRefresh: true,
sizeOverrides: null
},
'native': {
timedRefresh: 0,
userClickRefreshSelector: "",
timeoutRefreshOnceOnly: false,
fiftyPercentAdRefresh: true,
sizeOverrides: null
},
'square-fixed': {
timedRefresh: 30000,
userClickRefreshSelector: "",
timeoutRefreshOnceOnly: false,
fiftyPercentAdRefresh: true,
sizeOverrides: null
},
'leaderboard-flex': {
timedRefresh: 0,
userClickRefreshSelector: "",
timeoutRefreshOnceOnly: false,
fiftyPercentAdRefresh: true,
sizeOverrides: null
},
'square-flex-2': {
timedRefresh: 30000,
userClickRefreshSelector: "",
timeoutRefreshOnceOnly: false,
fiftyPercentAdRefresh: true,
sizeOverrides: null
},
'square-flex-1': {
timedRefresh: 30000,
userClickRefreshSelector: "",
timeoutRefreshOnceOnly: false,
fiftyPercentAdRefresh: true,
sizeOverrides: null
},
'square-fixed-featured-comments': {
timedRefresh: 0,
userClickRefreshSelector: "",
timeoutRefreshOnceOnly: false,
fiftyPercentAdRefresh: true,
sizeOverrides: null
}
}
};
if (Mntl.AdMetrics) {
Mntl.AdMetrics.init("608516", "n30fd6f373aa24c308221acf51e0d754705", initialSlots.map(slot => slot.config.id), Date.now(), "0.1");
} else {
Mntl.AdMetrics = {
pushMetrics: () => { },
pushPageMetricsStart: () => { },
pushPageMetricsFinish: () => { }
};
}
Mntl.GPT.setMantleDependencies(mantleDependencies);
Mntl.GPT.init(options);
}());