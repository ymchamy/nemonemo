Mntl.utilities.scriptsOnLoad(document.querySelectorAll('script[data-glb-js="bottom"]'), function() {
var Mntl = window.Mntl || {};
window.Mntl.externalizeLinks.addPlugin(Mntl.externalizeLinkDefaultPlugin);
window.Mntl.externalizeLinks.init();(function(Mntl) {
const setup = {"clickToInitialize":false,"playlistUrl":"https:\/\/cdn.jwplayer.com\/v2\/playlists\/zFwOVf4f","skin":{"name":"mantle"},"mute":true,"advertising":{"client":"googima","vpaidmode":"enabled","rules":{"frequency":1},"forceNonLinearFullSlot":true,"vpaidcontrols":true,"autoplayadsmuted":true},"autostart":true,"nextUpDisplay":true,"preload":"metadata","captions":{"backgroundOpacity":65,"fontSize":16,"fontFamily":"Arial,Helvetica,sans-serif","edgeStyle":"none"},"aspectratio":"16:9","pauseotherplayers":"true","cast":{},"width":"100%"};
// JW player requires `playlist` to be populated for contextual playlists
setup.playlist = setup.playlistUrl;
const isImmediateAutoplay = false;
const playInView = 0;
const encodedPageURL = encodeURIComponent(window.location);
const domain = Mntl.utilities.getDomain();
const iuPath = '/' + Mntl.GPT.getDfpId() + '/ddm.' + domain.replace('.com', '.video') + (Mntl.GPT.isMobile() ? '.mob' : '');
function formatAdSizeArray(sizeArr) {
return sizeArr.map(function(sz) {
return sz.join('x');
}).join('|');
}
// Assign a randomly-generated, eight character, alpha-numeric value to this property.
setup.advertising.adscheduleid = Math.random().toString(36).substr(2,8);
// muid - used for audience targeting
setup.advertising.ppid = '8b07c27c-7a4d-4994-9796-387fa8a29513';
let custParams = '';
custParams += '&' + encodeURIComponent('slot') + '=' + encodeURIComponent('broadmatch');
const inFocus = window && window.document && window.document.hasFocus();
const durationParams = Mntl.JWPlayer.getDurationParams(0, true);
custParams += '&ttid=' + setup.mediaid;
custParams += '&play=' + Mntl.JWPlayer.getCustomPlayValue(setup.autostart, isImmediateAutoplay, playInView);
custParams += '&in_focus=' + inFocus;
custParams += '&videoduration=' + durationParams.duration;
custParams += '&duration_over=' + durationParams.durationOver;
custParams += '&duration_under=' + durationParams.durationUnder;
setup.advertising.schedule = [{
"offset": "pre",
"tag": [
'https://securepubads.g.doubleclick.net/gampad/ads?',
'sz=',
formatAdSizeArray([[640, 360]]),
'&iu=',
iuPath,
'&env=vp&hl=en&gdfp_req=1&impl=s&output=xml_vast2&unviewed_position_start=1&lid=',
'&url=',
encodedPageURL,
'&description_url=',
encodedPageURL,
'&correlator=',
Math.floor(Date.now() / 1000),
'&cust_params=',
Mntl.GPT.serializeAllTargeting(),
encodeURIComponent(custParams),
'&ad_rule=1'
].join('')
}];
Mntl.JWPlayer.init({
accountKey: "oxY0/BqWBX09BISmLN4/xuTz4IdZy713Cdjj4GyHOiYCUCyJ",
adSizes: [[640, 360]],
defer: true,
deferOnRFDS: false,
displayMode: "none",
divId: "mntl-jwplayer-broad__video_1-0",
enableBiddingWithTCData: false,
enableTVPEngagementBtns: false,
eventCategoryType: "Trending",
intersectionMargin: "250px",
isImmediateAutoplay: isImmediateAutoplay,
isImmediateStickyDisabled: false,
isIntersectionDisabled: false,
isMobileAdhesive: false,
isBroadVideo: true,
isPlaylist: true,
mediaSize: 1080,
playerId: "VV9TaHYf",
playInView: playInView,
showCaptions: true,
slot: "broadmatch",
rtbVideoConfig: {"maxduration":60,"minduration":0,"plcmt":2},
useDynamicVideoSizes: true,
skipExistingMediaContent: false,
stickyplay: false,
useMotionThumbnails: false
}, setup );
}(window.Mntl || {}));
(function(Mntl) {
Mntl.Tooltip.init({
defaultPositionX: "auto",
defaultPositionY: "auto"
});
})(window.Mntl || {});
(function(Mntl) {
Mntl.Tooltip.init({
defaultPositionX: "auto",
defaultPositionY: "auto"
});
})(window.Mntl || {});
(function(utils) {
utils.readyOrDeferred(() => {
const masonryInstance = document.getElementById('mntl-masonry-tax-card-list_1-0');
if (masonryInstance.dataset.noJs) return;
Mntl.MasonryList.init(masonryInstance, {autoResize: false, stretch: '.card__img, .card--no-image .card__content'});
});
})(window.Mntl.utilities || {});(function(utils) {
utils.readyOrDeferred(() => {
const masonryInstance = document.getElementById('mntl-masonry-tax-card-list_2-0');
if (masonryInstance.dataset.noJs) return;
Mntl.MasonryList.init(masonryInstance, {autoResize: false, stretch: '.card__img, .card--no-image .card__content'});
});
})(window.Mntl.utilities || {});});