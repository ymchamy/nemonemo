// Uses the default (unstyled!) Chosen datepicker, if
        // the native HTML5 date picker isn't available.
        //if (!Modernizr.inputtypes.date) $('.date').datepicker();
        $(document).ready(function () {

            /* Addded by Surendra as part of MVP1 Renewal Changes */
            var Querystring = window.location.pathname;
			let urlParams = new URLSearchParams(window.location.search);
            let Flag = urlParams.has('Flag').toString();

            if (Querystring != "/Account/Login") {

                if ($(window).width() <= 767) {
                    $('#spanLandingLoginMobile').css('display', 'none');
                    $('#spanLandingHomeMobile').css('display', 'inline-block');
                    $('#spanLandingHome').css('display', 'block');
                    $('#spanLandingLogin').css('display', 'none');
                    $('#spanLandigLoginIcon').css('visibility', 'hidden');
                    $('#spanLandigLoginMobileIcon').css('visibility', 'hidden');
                    $('#lexLandingHomeIcon').css('display', 'block');
                    $('#lexLandingHomeMobileIcon').css('display', 'inline-block');
					if (Flag == 'true') {
						$('#spanLandingLoginMobile').css('display', 'inline-block');
						$('#spanLandingHomeMobile').css('display', 'none');
						$('#spanLandingHome').css('display', 'none');
						$('#spanLandingLogin').css('display', 'block');
						$('#spanLandigLoginIcon').css('visibility', 'hidden');
						$('#spanLandigLoginMobileIcon').css('visibility', 'visible');
						$('#lexLandingHomeIcon').css('display', 'none');
						$('#lexLandingHomeMobileIcon').css('display', 'none');
					}
                   
                }
                else if ($(window).width() > 767) {
                    $('#spanLandingHome').css('display', 'block');
                    $('#spanLandingHomeMobile').css('display', 'inline-block');
                    $('#spanLandingLoginMobile').css('display', 'none');
                    $('#spanLandingLogin').css('display', 'none');
                    $('#spanLandigLoginIcon').css('visibility', 'hidden');
                    $('#spanLandigLoginMobileIcon').css('visibility', 'hidden');
                    $('#lexLandingHomeIcon').css('display', 'block');
                    $('#lexLandingHomeMobileIcon').css('display', 'inline-block');
					if (Flag == 'true') {

						$('#spanLandingHome').css('display', 'none');
						$('#spanLandingHomeMobile').css('display', 'none');
						$('#spanLandingLoginMobile').css('display', 'inline-block');
						$('#spanLandingLogin').css('display', 'block');
						$('#spanLandigLoginIcon').css('visibility', 'visible');
						$('#lexLandingHomeIcon').css('display', 'none');
						$('#spanLandigLoginMobileIcon').css('visibility', 'hidden');
						$('#lexLandingHomeMobileIcon').css('display', 'inline-block');

					}
                     
                }
            }

            /* Changes Endss */
            $('.date').datepicker({
                dateFormat: 'dd/mm/yy',
                changeMonth: true,
                changeYear: true,
                yearRange: "-100:+0",
                maxDate: '0'
            });
        });