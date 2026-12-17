if (!window.MagefanRocketJsCustomOptimization && window.require)
        require(['jquery', 'Magento_Customer/js/customer-data'], function ($, customer) {
            function updateMfGtmCustomerIdentifier(data) {
                if (data.mf_gtm_customer_identifier) {
                    localStorage.setItem('mf_gtm_customer_identifier', data.mf_gtm_customer_identifier);
                }
            }
            let customerData = customer.get('customer');

            customerData.subscribe(function (data) {
                updateMfGtmCustomerIdentifier(data);
            }.bind(this));
            updateMfGtmCustomerIdentifier(customerData());
        });