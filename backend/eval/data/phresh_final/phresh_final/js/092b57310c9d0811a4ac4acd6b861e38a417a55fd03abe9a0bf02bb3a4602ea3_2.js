function loadScript(tagSrc) {
var scriptTag = document.createElement('script'),
placeTag = document.getElementsByTagName("script")[0];
scriptTag.type = 'text/javascript';
scriptTag.async = true;
scriptTag.src = tagSrc;
placeTag.parentNode.insertBefore(scriptTag, placeTag);
}
window.mnjs = window.mnjs || {
customerId: "8CU6Z2D4V",
domain: window.location.hostname,
failSafeTimeout: 3e3,
version: 1.0,
isAdServerLoaded: false
};
var mnjsEndpoint = 'https://warp.media.net/js/tags/clientag.js?' + 'cid='
+ window.mnjs.customerId + '&dn=' + window.mnjs.domain + '&version=' +
window.mnjs.version;
loadScript(mnjsEndpoint);
window.mnjs.loadAdServer = setTimeout(function()
{
if (!window.mnjs.isAdServerLoaded) {
loadScript("https://securepubads.g.doubleclick.net/tag/js/gpt.js");
window.mnjs.isAdServerLoaded = true;
}
},window.mnjs.failSafeTimeout);
var googletag = googletag || {}; googletag.cmd = googletag.cmd || [];