$(document).ready(function () {

var genius_discount = 0;
	if (genius_discount == 0) {
		$('.genius_discount_section').addClass("hide");
		$('.no_genius_discount_section').removeClass("hide");
	} else {
			$( ".price_over_section" ).on( "mouseover", function(e) {
			  e.stopPropagation();
			  $( "#_jf50tiupl" ).removeClass( "hide" );

			} );

			$( "#price-area-block-id-19229" ).on( "mouseleave", function(e) {
			  e.stopPropagation();
			  $( "#_jf50tiupl" ).addClass( "hide" );

			} );

			$( "#price-area-block-id-19229" ).on( "click", function(e) {
			  e.stopPropagation();
			  $( "#_jf50tiupl" ).addClass( "hide" );

			} );
		
	}


});