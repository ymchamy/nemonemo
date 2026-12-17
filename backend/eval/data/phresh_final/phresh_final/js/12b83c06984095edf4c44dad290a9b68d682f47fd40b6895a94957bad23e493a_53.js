_satellite["_runScript2"](function(event, target, Promise) {

if (window.location.href.includes('kimberley')) {
  _satellite.cookie.set("KorW", "kimberley");
} else if (window.location.href.includes('wave') && window.location.href.includes('vanity')) {
  _satellite.cookie.set("KorW", "wave");
}

_satellite.logger.log("Value for cookie KorW: " + _satellite.cookie.get("KorW"));

});