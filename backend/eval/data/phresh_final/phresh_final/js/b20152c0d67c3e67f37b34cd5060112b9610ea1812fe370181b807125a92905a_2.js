var focusHtml = document.getElementById('focus');
var cookieId = focusHtml.getAttribute('data-focus-cookie');

//	['setting-name', enabled-by-default, has-toggle]
var focusSettings = [
	
 ['sticky-header', 0, 1],
	['mobile-footer', 1, 1],
	['fluid', 0, 1],
	['larger-font-size', 0, 1],
	['sticky-author-panel', 0, 1],
	['sticky-sidebar', 0, 1],
	['flip-sidebar', 0, 1],
	
	
]; 
for(var i = 0; i < focusSettings.length; i++) {
	var settingName = focusSettings[i][0];
	var isDefault = focusSettings[i][1];
	var allowToggle = focusSettings[i][2];
	if(allowToggle){
		var choice = localStorage.getItem(settingName);
		if( (choice === '1') || (!choice && (isDefault)) ){
			focusHtml.classList.add('enable--' + settingName + '');
		}
	} else if(isDefault){
		focusHtml.classList.add('enable--' + settingName + '');
	}
}

	var loadRandomBackground = function(){
		var randomBackgrounds = [ 1,4,];
		var randomBackground = randomBackgrounds[Math.floor(Math.random()*randomBackgrounds.length)];
		focusHtml.setAttribute('data-focus-bg', randomBackground);
		focusHtml.setAttribute('data-focus-bg-random', '');
	}


	
		var backgroundChoice = localStorage.getItem('focusBackground-' + cookieId + '') || '1';
		if (backgroundChoice == 'random'){
			loadRandomBackground();
		} else {
			focusHtml.setAttribute('data-focus-bg', '' + backgroundChoice + '');
		}