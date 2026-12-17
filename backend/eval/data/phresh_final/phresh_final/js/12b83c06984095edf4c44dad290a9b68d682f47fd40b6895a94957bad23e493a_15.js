require([
            "dataServicesBase",
            "magentoStorefrontEvents",
            "https://www.highgrovebathrooms.com.au/static/version1761814028/frontend/Ose/Responsive/en_AU/Ose_LiveSearchStorefrontPopover/js/SearchAsYouType.js"
        ],
        function () {
        new window.LiveSearchAutocomplete({
                    environmentId: "13821834\u002Dac93\u002D40ed\u002Dba89\u002Ddb88bab3e2fe",
                    websiteCode: "base",
                    storeCode: "store_group",
                    storeViewCode: "highgrove_bathrooms",
                    config: {
                        pageSize: "7",
                        minQueryLength: "1",
                        currencySymbol: "\u0024",
                        currencyCode: "AUD",
                        currencyRate: "1",
                        displayOutOfStock: "1",
                        allowAllProducts: "",
                        locale: "en_AU"
                    },
                    context: {
                        customerGroup: "b6589fc6ab0dc82cf12099d1c2d40ab994e8410c"
                    }
                });
    })