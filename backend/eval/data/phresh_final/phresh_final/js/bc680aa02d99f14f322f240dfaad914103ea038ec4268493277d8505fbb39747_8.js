$(function () {
    $("#btn").click(function() {
		$('tr').show();
 $('tr').not('thead tr').not('.country-past').not('.country').hide();
        $("#btn4").removeClass( "reset" );
    });
	$("#btn1").click(function() {
		$('tr').show();
	  $('tr').not('thead tr').not('.region-past').not('.region').hide();
        $("#btn4").removeClass( "reset" );
    });
	$("#btn2").click(function() {
	   $('tr').show();
	 $('tr').not('thead tr').not('.nap-past').not('.nap').hide();
        $("#btn4").removeClass( "reset" );
    });
		 $("#btn3").click(function() {
			 $('tr').show();
      $('tr').not('thead tr').not('.govt-past').not('.govt').hide();
             $("#btn4").removeClass( "reset" );
    });
    $("#btn4").click(function() {
			 $('tr').show();
         $("#btn4").addClass( "reset" );
    });
});