//Render slideshow if info advacned items contain one.
	$(document).ready(function (e) {
		$('#divInfoAdv234eeec5-615f-4b6e-aa71-82713b56ef2b .InfoAdvanced.widgetItem').each(function () {
			renderSlideshowIfApplicable($(this));		
		});
	});