$(document).ready(function(){
		$(".focus-picker__item").on('click', function(){ var backgroundClass = $(this).attr("data-focus-bg"); setBackgroundImageSrc(backgroundClass); });
	});