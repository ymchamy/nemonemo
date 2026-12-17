$('.hprt-conditions-modal_trigger').on('click', function(e) {
          e.preventDefault();
		  console.log('tool tip clicked open modal');
          $('.tooltip_modal').removeClass('hide');
		  $(".tooltip_modal").removeClass("bui-overlay--lock-scroll");
		  $(".tooltip_modal").addClass("bui-overlay--active");

 });