let server = (document.srdev) ? 'https://cdn.ssref.net/nocdn/dev/' + document.srdev.substring(0, 15) : "https://cdn.ssref.net/req/202508071";
let _sr_modern_url = server 
	+ "/js/pfr" 
	+ "/sr"+ ((document.srdev) ? "" : "-min")	+ ".js"
;
loadJS( _sr_modern_url, function() { vjs_ready(sr_fire_js); });