//Render slideshow if info advacned items contain one.
	$(document).ready(function (e) {
		$('#divInfoAdvcb9be13b-e30f-4f13-9e61-dcfc021c25ad .InfoAdvanced.widgetItem').each(function () {
			renderSlideshowIfApplicable($(this));		
		});
	});