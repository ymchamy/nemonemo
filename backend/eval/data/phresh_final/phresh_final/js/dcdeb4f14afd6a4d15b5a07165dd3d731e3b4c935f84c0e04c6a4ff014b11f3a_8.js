function submitEnable() {
                 var button = document.getElementById('wp-submit');
                 if (button === null) {
                     button = document.getElementById('submit');
                 }
                 if (button !== null) {
                     button.removeAttribute('disabled');
                 }
                 var woo_buttons = [".woocommerce-form-login button",".woocommerce-form-register button",".woocommerce-ResetPassword button"];
                 if (typeof jQuery != 'undefined') {
                     jQuery.each(woo_buttons,function(i,btn) {
                         jQuery(btn).removeAttr('disabled');
                     });
                 }
             }
    function submitDisable() {
                 var button = document.getElementById('wp-submit');
                 if (button === null) {
                     button = document.getElementById('submit');
                 }
                 if (button !== null) {
                     button.setAttribute('disabled','disabled');
                 }
                 var woo_buttons = [".woocommerce-form-login button",".woocommerce-form-register button",".woocommerce-ResetPassword button"];
                 if (typeof jQuery != 'undefined') {
                     jQuery.each(woo_buttons,function(i,btn) {
                        jQuery(btn).attr('disabled','disabled');
                     });
                 }
             }