require(['jquery'], function($){
            $(function($) {
                $('.product-item-info a').each(function() {
                    $(this).attr('data-item-page', 1);
                })
            });
        });