// <!--
	window.$ = window.$ || window.parent.$;

	$(window).on('load', function () {
		//Wait for the DOM to load completely before executing carousel logic since its all based on carousel width which wont come out correct until the DOM has loaded. Vishal
		if(!window.carouselsToInit){
			window.carouselsToInit = new Array();
		}
		var widgetNewsFlashf04670c043e744d0b720b132a2f3ba5e = function()
		{
			var widgetWindow = $('#widgetNewsFlashf04670c0-43e7-44d0-b720-b132a2f3ba5e').find('.cpWindow')[0];
			if(widgetWindow){
				if(widgetWindow.clientWidth != 0){
					window.setTimeout(function(){
						$('#widgetNewsFlashf04670c0-43e7-44d0-b720-b132a2f3ba5e').adaptiveCarousel({
							minSlideWidth: 200,
							maxSlideWidth: 350,
							gutterWidth: 40,
							circular: true,
							teaser: false,
							transitionTiming: 500,
							noImageRequired: false
							});
					}, 250);
					var index = window.carouselsToInit.indexOf(widgetNewsFlashf04670c043e744d0b720b132a2f3ba5e);
					if (index > -1) {
						window.carouselsToInit.splice(index, 1);
					}
				}
			}
		}
		var indexCarouselsToInit = window.carouselsToInit.indexOf(widgetNewsFlashf04670c043e744d0b720b132a2f3ba5e);
		if (indexCarouselsToInit === -1) {
			window.carouselsToInit.push(widgetNewsFlashf04670c043e744d0b720b132a2f3ba5e);
		}

		if (window.carouselsToInit) {
			window.carouselsToInit.forEach(function (carouselToInit) { carouselToInit(); });
		}

		if (window.Pages.onResizeHandlers){
			window.Pages.onResizeHandlers.forEach(function(car){car();});
		}
	});

	if (Modernizr.touch) {
		var $pages = typeof window.Pages == 'undefined' ? window.parent.Pages : window.Pages;
		$.when($pages.rwdReady).done(function () {
			//only for responsive sites
			if (typeof($$) !== 'undefined') {
				$$('#widgetNewsFlashf04670c0-43e7-44d0-b720-b132a2f3ba5e').on('swipeRight', function (e, a) {
					$(this).adaptiveCarousel("moveBack");
				});
				$$('#widgetNewsFlashf04670c0-43e7-44d0-b720-b132a2f3ba5e').on('swipeLeft', function (e) {
					$(this).adaptiveCarousel("moveForward");
				});
			}
		});
	}
	// -->