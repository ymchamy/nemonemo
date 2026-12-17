//Render slideshow if info advacned items contain one.
	$(document).ready(function (e) {
		$('#divInfoAdvbe1ca185-a49f-4b39-b193-4b4bbb060e01 .InfoAdvanced.widgetItem').each(function () {
			renderSlideshowIfApplicable($(this));		
		});
	});