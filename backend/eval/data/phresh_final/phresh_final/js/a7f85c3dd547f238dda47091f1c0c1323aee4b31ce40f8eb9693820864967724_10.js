var today_temp = Date.now();
	  var today_temp = moment().format('YYYY-MM-DD');
	  

	  
	  
	  function onSelectedCalendar(start) {
        s_date = start.locale('en').format('dddd D MMMM YYYY');
        $("#start_calendar_date").html(s_date);
        
        s_date_short = start.locale('en').format('dddd D MMMM');
        $("#start_bottom_calendar_date").html(s_date_short);

        s_date_day = start.locale('en').format('D');
        $("#start_calendar_day").html(s_date_day);

        var s_dateObj = new Date(start);
        var s_momentObj = moment(s_dateObj);
        utc_start = s_momentObj.locale('en').format('YYYY-MM-DD');
        $("#checkin").val(utc_start);
        $(".checkin").val(utc_start);
		
		const temp_toda_date = utc_start;
		localStorage.setItem("temp_toda_date", "John");
		
		//check if movein date is not today and remove disabled from button
//////////////////////////////////////////////////////////////////////////////////////////////////////////////		 

		//save exact checkin time for countdoun times - to de stored in db
	  var checkin_time = Date.now();
	  var checkin_time = moment().format('YYYY-MM-DD HH:mm:ss');
	  $("#checkin_time").val(checkin_time);
	  console.log('checkin_time = ' + checkin_time);
	  
	  
	  //transfor dates in milisecond and comapre
	  today_temp_ms = new Date(today_temp);
	  utc_start_ms = new Date(utc_start);
	  
	  //today_temp_ms = today_temp.getTime();
	  //utc_start_ms = utc_start.getTime();
	  
	  console.log('today_temp_ms = ' + today_temp_ms);
	  console.log('utc_start_ms = ' + utc_start_ms);
	  
	  if (utc_start_ms > today_temp_ms) {
		  
		  
		   var is_booked = 0;
				if (is_booked == 1) { 
				 console.log('IS BOOKED >>> utc_start_ms > today_temp_ms - enable booking button');
				$('.js-reservation-button').prop("disabled", true); 
				$('.js-sb-frm-hp').prop("disabled", true); 
				$('.xp__dates xp__group').css("pointer-events", "none"); 
				$('.xp__dates.xp__group').prop("style", "cursor: not-allowed!important;"); 
				$('.xp__dates.xp__group').prop("onclick", "return false;"); 
				
				$('.genius_discount_section_already_paid').addClass("hide"); 
				$('.genius_discount_section_already_paid').addClass("hide"); 
				 
				
				} else {
				
			  console.log('IS NOT BOOKED >>> utc_start_ms > today_temp_ms - enable booking button');
			  $('.no-dates-availability-msg').addClass("hide");
			  $('.js-reservation-button__text').text("I'll reserve");
			  $('.js-reservation-button').prop("disabled", false); 			
					
				}
		  

		  
	  } else {
		  console.log('utc_start_ms < today_temp_ms - keep booking button DISABLEd');
 
	  }
	  
	  
//	  console.log('utc_start = ' + utc_start);
//	  console.log('temp_toda_date = ' + temp_toda_date);
//	  console.log('today_temp = ' + today_temp);
	  
//////////////////////////////////////////////////////////////////////////////////////////////////////////////





        // $months = $(".search_month_guest").val();
        $(".months-calculated").html("1");
        
        $monthly_rate = parseInt($("#monthly-rate").val());
        $accomodation_rate = $("#months_to_pay").val() * parseFloat($monthly_rate);
        $("#accomodation-rate").data('value', $accomodation_rate);
        

        // offer selector
        $("#offerSelector").empty().append($('<option>', {
           disabled: true,
           value: 0,
           text: "0"
        }));
        $("#offerSelector").append(new Option("1 " + Array(10).fill('\xa0').join('') + " (" + $("#accommodation-currency").html() + " " + $("#accomodation-rate").data("value") + ")", "1"));

        App.setupCurrencyConvert();


		//custom cancel ..same day
        //cancel_date = start.subtract(2, "days").locale('en').format('dddd D MMMM YYYY');
        //$("#cancelTillDate").html(cancel_date);
		
		cancel_date = start.subtract(0, "days").locale('en').format('dddd D MMMM YYYY');
        $("#cancelTillDate").html(cancel_date);
		
		
		
		
		
        
        
        $("#totalPriceWarning").removeClass("hide");
        $("#totalPriceLabel").removeClass("hide");
        $("#selectDatesWarning").addClass("hide");
        
        $('.popup-box').attr("style", "display: none !important");
      }











      function formatRangePrices(start,end){
        if (parseInt(start)!==start) {
          var start = moment(start);
          var end = moment(end);
          $nights = end.diff(start, "days")
        } else {
          $nights = parseInt((end-start)/60/60/24);
        }

        // console.log($nights);

        $nightly_rate = parseInt($("#nightly-rate").val());
        $(".nights-calculated").html($nights);
      
        $accomodation_rate = $nights * $nightly_rate;
        $("#accomodation-rate").data('value', $accomodation_rate);

        // console.log($accomodation_rate);
        // console.log($accomodation_rate/10);
        
        

        // offer selector
        $("#offerSelector").empty().append($('<option>', {
           disabled: true,
           value: 0,
           text: "0"
        }));
        $("#offerSelector").append(new Option("1 " + Array(10).fill('\xa0').join('') + " (" + $("#accommodation-currency").html() + " " + $("#accomodation-rate").data("value") + ")", "1"));

        App.setupCurrencyConvert();
      }

      function onSelectedRangeCalendar(start,end){
        var s_dateObj = new Date(start);
        var s_momentObj = moment(s_dateObj);
        utc_start = s_momentObj.locale('en').format('YYYY-MM-DD');
        
        var e_dateObj = new Date(end);
        var e_momentObj = moment(e_dateObj);
        utc_end = e_momentObj.locale('en').format('YYYY-MM-DD');

        $("#checkin").val(utc_start);
        $("#checkout").val(utc_end);
        $(".checkin").val(utc_start);
        $(".checkout").val(utc_end);
      
        s_date = start.locale('en').format('dddd D MMMM YYYY');
        $("#start_calendar_date").html(s_date);
        s_date_short = start.locale('en').format('dddd D MMMM');
        $("#start_bottom_calendar_date").html(s_date_short);

         
          // to do
        

        cancel_date = start.subtract(2, "days").locale('en').format('dddd D MMMM YYYY');
        $("#cancelTillDate").html(cancel_date);

        
        
        $("#totalPriceWarning").removeClass("hide");
        $("#totalPriceLabel").removeClass("hide");
        $("#selectDatesWarning").addClass("hide");
        
        $('.popup-box').attr("style", "display: none !important");
        $("body").scrollTo("#availability_target", 500);
      }

      // functions ending
	  
	  


      $(document).ready(function(){
        // loading populate dates
        
         
		  
		  //if is booked the change start_calendar_date_short to booking date from DB
		   var is_booked = 0;
				if (is_booked == 1) {
					        start_calendar_date_short = "Wednesday 22 October"
							start_calendar_date = "Wednesday 22 October 2025"
							
							console.log ('IS BOOKED >> start_calendar_date_short: ' + start_calendar_date_short);
							console.log ('IS BOOKED >> start_calendar_date: ' + start_calendar_date);
							$('#alreadyBooked').show();
							$('.js-reservation-button__text').text("Already booked");
							$('.js-reservation-button').prop("disabled", true); 
							$('#cta-list-item--immediate-conf_text').addClass("hide"); 
							$('#cta-list-item--immediate-no_fees').addClass("hide"); 
							
							$('.genius_discount_section_already_paid').addClass("hide"); 
							$('.genius_discount_section_already_paid').addClass("hide"); 
							
							
							//display number of months from DB
							
							//$(".auto_select_month1").val(0);
							//$(".auto_select_month2").val(0);
							$('.auto_select_month1 option[value=0]').attr("selected", "selected");
							$('.auto_select_month2 option[value=0]').attr("selected", "selected");
							
							//$('.auto_select_month1 option[value="0]"').prop('selected', true).change();
							//$('.auto_select_month2 option[value="0]"').prop('selected', true).change();

					}else {
						
						    start_calendar_date_short = "Tuesday 28 October"
							start_calendar_date = "Tuesday 28 October 2025"
							
							console.log ('IS NOT BOOKED >> start_calendar_date_short: ' + start_calendar_date_short);
							console.log ('IS NOT BOOKED >> start_calendar_date: ' + start_calendar_date);
					}
		  
		  

		  
		  
          start_calendar_day = "28"
          $.cookie('checkin', '2025-10-28');
        
        $("#start_calendar_date").html(start_calendar_date);
        $("#start_calendar_day").html(start_calendar_day);
        $("#start_bottom_calendar_date").html(start_calendar_date_short);

         
          // to do
        

        
        var s_dateObj = new Date(start_calendar_date);
        var s_momentObj = moment(s_dateObj);
        var s_momentString = s_momentObj.locale('en').format('YYYY-MM-DD');
        $("#checkin").val(s_momentString);
        $(".checkin").val(s_momentString);

         
          // to do
        

        // generate cancel date
        
        cancel_date = "2025-10-28"
        $("#cancelTillDate").html(cancel_date);

        // format prices
        
          start_prices_date = "2025-10-28"
          end_prices_date = ""
        
        formatRangePrices(start_prices_date,end_prices_date);

         

          // var $top_picker = new Lightpick({
          //   field: document.getElementById('top-range-calendar'),
          //   singleDate: true,
          //   selectForward: true,
          //   minDate: moment().add(3, 'day'),
          //   numberOfMonths: 1,
          //   inline: true,
          //   footer: true,
          //   autoclose: true,
          //   lang: 'en',
          //   tooltipNights: true,
          //   locale: {
          //     tooltip: {
          //       one: 'night',
          //       other: 'nights'
          //     }
          //   },
          //   onSelect: function(date){
          //     onSelectedCalendar(date);
          //   }
          // });
  
          // $("#reset-calendar-dates").click(function() {
          //   $top_picker.reset();
          // });






			//minDate: moment().add(3, 'day'),

          var $bottom_picker = new Lightpick({
            field: document.getElementById('bottom-range-calendar'),
            singleDate: true,
            selectForward: true,
            minDate: moment().add(3, 'day'),
            numberOfMonths: 1,
            inline: true,
            footer: true,
            autoclose: true,
            lang: 'en',
            onSelect: function(date){
              onSelectedCalendar(date);
              $("body").scrollTo("#availability_target", 500);
            }
          });
  
          $("#reset-calendar-dates").click(function() {
            $bottom_picker.reset();
          });

        
      });

      // guests labels
      $(document).ready(function(){
        // guest numbers
        $('.search_adult_plus').on('click', function(e) {
          e.preventDefault();
          var adult_guest = parseInt($('.search_adult_guest').val());

          adult_guest++;
          $('.search_homey_adult').text(adult_guest);
          $('.search_adult_guest').val(adult_guest);

          updateGuestsLabel();
        });

        $('.search_adult_minus').on('click', function(e) {
          e.preventDefault();
          var adult_guest = parseInt($('.search_adult_guest').val());
          
          if (adult_guest == 1) return;
          adult_guest--;
          $('.search_homey_adult').text(adult_guest);
          $('.search_adult_guest').val(adult_guest);

          updateGuestsLabel();
        });

        $('.search_child_plus').on('click', function(e) {
          e.preventDefault();
          var child_guest = parseInt($('.search_child_guest').val());

          child_guest++;
          $('.search_homey_child').text(child_guest);
          $('.search_child_guest').val(child_guest);

          updateGuestsLabel();
        });

        $('.search_child_minus').on('click', function(e) {
          e.preventDefault();
          var child_guest = parseInt($('.search_child_guest').val());

          if (child_guest == 0) return;
          child_guest--;
          $('.search_homey_child').text(child_guest);
          $('.search_child_guest').val(child_guest);

          updateGuestsLabel();
        });

        $('.search_infant_plus').on('click', function(e) {
          e.preventDefault();
          var infant_guest = parseInt($('.search_infant_guest').val());

          infant_guest++;
          $('.search_homey_infant').text(infant_guest);
          $('.search_infant_guest').val(infant_guest);

          updateGuestsLabel();
        });

        $('.search_infant_minus').on('click', function(e) {
          e.preventDefault();
          var infant_guest = parseInt($('.search_infant_guest').val());

          if (infant_guest == 0) return;
          infant_guest--;
          $('.search_homey_infant').text(infant_guest);
          $('.search_infant_guest').val(infant_guest);

          updateGuestsLabel();
        });
      });

      function updateGuestsLabel(){
        var adult_guest = parseInt($('.search_adult_guest').val());
        var child_guest = parseInt($('.search_child_guest').val());
        var infant_guest = parseInt($('.search_infant_guest').val());

        total_guests_html = adult_guest + " Adults &bull; " + child_guest + " Children &bull; " + infant_guest + " Infants";

        $(".guests-label").html(total_guests_html);
      }


	  function process_dates(){
		  var is_booked = 0;
		  if (is_booked == 0) {
			  
			  console.log ("is not booked / invoiced");
			  
			   $( "#c-generic-loading-overlay-holder" ).css( "display","block" );
			   $( "#loader-overlay" ).css( "display","block" );
			
				
				
				delaytime = 5000;				
				setTimeout(function () {$( "#hprt-form" ).trigger( "submit" );}, delaytime);
			  
			  
		  } else {
			  $('#alreadyBooked').show();
			  console.log ("is already booked / invoiced");
			  
		  }
	  }



      
        // long term - stay months
        $(document).ready(function(){
          st_date = $("#checkin").val();
          var st_dateObj = new Date(st_date);
          var st_momentObj = moment(st_dateObj);
          
		  var guestname = "Your Name";
		  var resdate = "Wednesday 22 October 2025";
		  var alreadytext = "Dear " +guestname+", you have already booked this property "+resdate+".";
		  
		  
		  
		  var is_booked = 0;
            onSelectedCalendar(st_momentObj);
          
			if (is_booked == 1) {
			  	console.log ("is invoiced.. block dates");
				$('.no-dates-availability-msg').addClass("hide");
				$(".already_booked").removeClass("hide");
				$(".already_booked_text").text(alreadytext);
				//coronavirus-main-funnel-banner bui-alert--info
				$( ".coronavirus-main-funnel-banner " ).removeClass( "hide" );
		  } else if (is_booked == "0") {
				console.log ("is not invoiced.. do nothing");
			}

		 
		  
		  //$('.auto_select_month2 option[value=1]').attr('selected','selected');
		  //$(".auto_select_month2 select").val("value=1").change();
		  
		  

		  
          $(".trp_months").val(1);
          $("#stay_months").val(1);
		  
          $('.trp_months').change(function(){
            $s = $(this).val();
            $("#stay_months").val($s);
            $(".trp_months").val($s);

            st_date = $("#checkin").val();
            var st_dateObj = new Date(st_date);
            var st_momentObj = moment(st_dateObj);
            onSelectedCalendar(st_momentObj);
    
            $("body").scrollTo("#availability_target", 500);
          });
        });