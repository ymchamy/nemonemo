function validatesubscribe()
        {
            var susbcribe_email = jQuery("#susbcribe_email").val();
            if(susbcribe_email=='')
            {   
                jQuery("#newsletter-popup-error p").html("Please enter a valid email address.");
                jQuery("#newsletter-popup-error").removeClass('d-none');
            }
            else if( !validateEmail(susbcribe_email))
            {
                jQuery("#newsletter-popup-error p").html("Please enter a valid email address.");
                jQuery("#newsletter-popup-error").removeClass("d-none");
            }
            else
            {
                jQuery("#newsletter-popup-error").addClass("d-none");
                jQuery('form#newsletter-popup').submit();
            }
            
        }
        function validateEmail(email) {
          var regex = /^([a-zA-Z0-9_.+-])+\@(([a-zA-Z0-9-])+\.)+([a-zA-Z0-9]{2,4})+$/;
          return regex.test(email);
        }