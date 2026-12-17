//Render slideshow if info advacned items contain one.
	$(document).ready(function (e) {
		$('#divInfoAdve21f2ee3-01a2-4b36-b3fd-629aabcc2f60 .InfoAdvanced.widgetItem').each(function () {
			renderSlideshowIfApplicable($(this));		
		});
	});