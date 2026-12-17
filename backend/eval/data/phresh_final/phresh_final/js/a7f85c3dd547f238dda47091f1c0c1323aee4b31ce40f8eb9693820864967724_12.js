$(document).ready(function(){
	
	
	var is_paid = 0;
	var is_booked = 0;
	
	if (is_paid == 1) {
		$('.coronavirus-main-funnel-banner').addClass("hide"); 
		$('#corner_clock').addClass("hide"); 
		
	} 
	
	//if (is_booked == 1) {
		
		var guestname = "Your Name";
		
		var confcode = "0";
		var conf_code_db_nr = confcode.replace(/[^0-9]/gi, '');
		var pincode = 3538;
		//console.log ('conf_code_db_nr: ' + conf_code_db_nr);


		$('#profile-menu-trigger--title').text(guestname); 
		$('.myaccountmenu').removeClass("hide"); 


	   $("#findbookingbutt").click(
		  function(event) {
			 event.preventDefault();
			 //alert('find butt pressed');
			 
			 var conf_nr = $('.confirmation_number').val();
			 var pin_nr = parseInt($('.pin_number').val());
			 
			 //console.log('confcode: ' + confcode );
			 //console.log('conf_nr: ' + conf_nr );
			 
			 
			var conf_nr_digits = conf_nr.replace(/[^0-9]/gi, ''); // Replace everything that is not a number with nothing
			var conf_nr_digits_number = parseInt(conf_nr_digits, 10);
			 
			 //console.log('conf_nr_digits:' + conf_nr_digits);
			 //console.log('conf_nr_digits_number:' + conf_nr_digits_number)
			 
			 
			 
			 //if ((conf_nr == confcode) || (conf_nr_digits_number == conf_nr)) {
			if (conf_code_db_nr == conf_nr_digits_number) {
				 $('.confcode_error').addClass("hide");
				 //console.log('conf_nr == confcode OR conf_nr_digits_number == confcode' );
				 
			 } else {
				 $('.confcode_error').removeClass("hide");
				 //console.log('conf_code_db_nr === conf_nr_digits_number  NOT equal');
			 }
			 
			 if (pin_nr === pincode) {
				 $('.pincode_error').addClass("hide");
				 //console.log('pin_nr == pincode');
				 
			 } else {
				 $('.pincode_error').removeClass("hide");
				  //console.log('pin_nr NOT equal with pincode');
			 }			 
			 
			 if ((conf_code_db_nr == conf_nr_digits_number) && (pin_nr === pincode)) {
				 
				 //console.log('all ok ... form will be submitted');
				 $('#gotobooking').submit();
				 
				 
			 }
			 
			 
		  }
	   );





		
		
	//}	
	
	$('.myaccountmenu').click(function(){ 
		$('.bui-dropdown__content_menu').removeClass("hide"); 
	});
	
	$('#openfindbookingmodal').click(function(){ 
	
		$('.checkpinpopup').removeClass("hide"); 
		$('.bui-dropdown__content_menu').addClass("hide"); 
	
	});
	
	//after click on find booking   openfindbookingmodal  ::: unhide 
	

	
	
	
	
	

});