let dataLayerObj = {
		'event' : 'pageLoad',
		'type' : 'Global Home Landing',
		'funnelStage' : 'Awareness',
		'segments' : 'All - Home',
		'category' : 'NA',
		'product' : 'NA',
		'subProduct' : 'NA'
	}
if (document.cookie.indexOf("cookiesAccepted=true") >= 0) {
	window.dataLayer.push(dataLayerObj);
}