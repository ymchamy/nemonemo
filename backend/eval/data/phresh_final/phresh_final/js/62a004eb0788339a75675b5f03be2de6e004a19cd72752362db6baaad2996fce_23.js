//Render slideshow if info advacned items contain one.
	$(document).ready(function (e) {
		$('#divInfoAdvd45d8c18-f210-45a1-9a36-bde570b052f8 .InfoAdvanced.widgetItem').each(function () {
			renderSlideshowIfApplicable($(this));		
		});
	});