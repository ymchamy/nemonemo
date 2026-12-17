window.ga4ParentVsChild = 'parent';
        window.ga4VariantEnabled = '0';
        require(['jquery','weltpixel_ga4_persistentLayer','weltpixel_ga4_gtm', 'Magento_Customer/js/customer-data'],
            function ($, wpGa4PersDl ,wpGa4gtm, customerData) {
                if (window.ga4AllowServices) {
                    $(document).ajaxComplete(function (event, xhr, settings) {
                        if (settings.url.search('/customer\/section\/load/') > 0) {
                            var response = xhr.responseJSON;
                            if (response.wp_ga4) {
                                var dataLayerData = $.parseJSON(response.wp_ga4.datalayer);
                                for (index in dataLayerData) {
                                    window.dataLayer.push({ecommerce: null});
                                    window.dataLayer.push(dataLayerData[index]);
                                }
                            }
                        }
                    });
                    var wpPersDlOptions = {'storageExpiryTime': 30 };
                    var wpGtmOptions = {
                        'enabled': 0,
                        'persDataLayer': wpGa4PersDl
                    };
                    wpGa4PersDl.init(wpPersDlOptions);
                    wpGa4gtm.trackPromotion(wpGtmOptions);
                }
            });