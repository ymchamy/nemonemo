require(['jquery', 'ajaxinfinitescroll'], function($){
            $(function($) {
                window.loadingImage = 'https://www.highgrovebathrooms.com.au/static/version1761814028/frontend/Ose/Responsive/en_AU/WeltPixel_AjaxInfiniteScroll/images/ias-spinner.gif';
                window.wp_ajax_useCustomPlaceholder = '0';
                window.wp_ajax_placeholderCustomWidth = '100%';
                window.textLoadingMore = 'Loading more products, please wait...';
                window.showCanonical = '0';
                window.ajaxCanonicalRefresh = 'https://www.highgrovebathrooms.com.au/ajaxcatalog/canonical/refresh/';
                window.displaySwatchClass = '';
                if (window.ajaxCatalog == 'infiniteScroll') {
                    ajaxInfiniteScroll.initInfiniteScroll();
                } else if (window.ajaxCatalog == 'nextPage') {
                    ajaxInfiniteScroll.initNextPage();
                }

                $('.product.photo.product-item-photo').on('click', function(e) {
                    if(!e.metaKey) {
                        var page = $(this).attr('data-item-page');
                        var url = window.location.href;
                        ajaxInfiniteScroll.resetIasPagination(page, url);
                        var href = $(this).attr('href');
                        window.location.href = href;
                    }

                })

            });
        });