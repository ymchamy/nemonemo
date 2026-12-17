//Render slideshow if info advacned items contain one.
	$(document).ready(function (e) {
		$('#divInfoAdvf512bc37-a7b7-465b-85c9-ccf5dde41b63 .InfoAdvanced.widgetItem').each(function () {
			renderSlideshowIfApplicable($(this));		
		});
	});