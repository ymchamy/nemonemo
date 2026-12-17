document.addEventListener('DOMContentLoaded', function() {
      if(_GET_C_SETTING_('page_ca') == 'customer_login' || _GET_C_SETTING_('page_ca') == 'customer_register') {
        emailAutoFill('.mo-form-item[name="email"]','#email')
      }
      if((_GET_C_SETTING_('page_ca') == 'order_checkout' || _GET_C_SETTING_('page_ca') == 'orderonepage_index') && document.querySelector('.order_email') !== null) {
        emailAutoFill('.order_email .order_text_box','input[name="email"]')
      }
    });