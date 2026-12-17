// toggle login form if not logged in when you click on wishlist button
    require([
            'jquery',
            'uiComponent',
            'Magento_Customer/js/customer-data',
            'Magento_Wishlist/js/wishlist',
            'Magento_Ui/js/model/messageList'
        ], function ($) {
            'use strict';
            
            $('body').on('click', 'a[data-action="add-to-wishlist"]', function (event) {
                event.preventDefault();
                event.stopPropagation();
                toggleAccount(event);
            })
        });