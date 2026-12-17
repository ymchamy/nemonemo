///////// Disable C-key ////////////////////////
function disableselect(e) {
	return true;
}
function reEnable() {
	return true;
}
document.onselectstart = new Function("return false");
if (window.sidebar) {
	document.onmousedown = disableselect;
	document.onclick = reEnable;
}