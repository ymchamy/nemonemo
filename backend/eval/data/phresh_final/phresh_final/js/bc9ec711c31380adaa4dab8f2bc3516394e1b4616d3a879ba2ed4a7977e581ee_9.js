jQuery(function($){		function load_authorize_net_cim_echeck_payment_form_handler() {
			window.wc_authorize_net_cim_echeck_payment_form_handler = new WC_Authorize_Net_Payment_Form_Handler( {"plugin_id":"authorize_net_cim","id":"authorize_net_cim_echeck","id_dasherized":"authorize-net-cim-echeck","type":"echeck","csc_required":false,"csc_required_for_tokens":false,"logging_enabled":false,"lightbox_enabled":false,"login_id":"55t22ZhTd","client_key":"9TWEJ5zC4egWK7B7bD5Df4c2GseHq5Hv7srR4353cJDDCuww83juXqPP285hFw7a","general_error":"An error occurred, please try again or try an alternate form of payment.","ajax_url":"https:\/\/www.schulercabinetry.com\/wp-admin\/admin-ajax.php","ajax_log_nonce":"f524ebecc9"} );window.jQuery( document.body ).trigger( "update_checkout" );		}

		try {

			if ( 'undefined' !== typeof WC_Authorize_Net_Payment_Form_Handler ) {
				load_authorize_net_cim_echeck_payment_form_handler();
			} else {
				window.jQuery( document.body ).on( 'wc_authorize_net_payment_form_handler_loaded', load_authorize_net_cim_echeck_payment_form_handler );
			}

		} catch ( err ) {

			
		var errorName    = '',
		    errorMessage = '';

		if ( 'undefined' === typeof err || 0 === err.length || ! err ) {
			errorName    = 'A script error has occurred.';
			errorMessage = 'The script WC_Authorize_Net_Payment_Form_Handler could not be loaded.';
		} else {
			errorName    = 'undefined' !== typeof err.name    ? err.name    : '';
			errorMessage = 'undefined' !== typeof err.message ? err.message : '';
		}

		
		jQuery.post( 'https://www.schulercabinetry.com/wp-admin/admin-ajax.php', {
			action:   'wc_authorize_net_cim_echeck_payment_form_log_script_event',
			security: '1e13d3be42',
			name:     errorName,
			message:  errorMessage,
		} );

				}
		});