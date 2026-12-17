jQuery(window).scroll(function(){
		    if (jQuery(window).scrollTop() >= 50) {
		        jQuery('.ut-header-floating').addClass('sticky_header');
			}
		    else {
		        jQuery('.ut-header-floating').removeClass('sticky_header');
		    }
		});

		// Sticky header add class 
		jQuery(window).scroll(function() {    
		    var scroll = jQuery(window).scrollTop();

		    if (scroll >= 1) {
		        jQuery("body.home #header-section").addClass("header-white-skin");
		    } else {
		        jQuery("body.home #header-section").removeClass("header-white-skin");
		    }
		});