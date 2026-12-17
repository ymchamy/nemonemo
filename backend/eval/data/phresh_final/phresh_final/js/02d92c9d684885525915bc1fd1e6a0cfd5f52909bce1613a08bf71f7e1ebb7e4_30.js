/**
             * To avoid polluting the global scope or clashing with other plugins, using a namespace `ProductVariationTable`
             * 
             * We will store the previous quantity values here.
             * 
             */
            window.ProductVariationTable = window.ProductVariationTable || {};
            window.ProductVariationTable.previousQty = {};

            jQuery(document).ready(function($) {

                // Pushing the initial quatity values to store.
                $('table.variant tbody input.qty').each(function() {
                    const $input = $(this);
                    const productId = $input.attr('id');
                    if (productId) {
                        window.ProductVariationTable.previousQty[productId] = $input.val();
                    }
                });

                $(document.body).on('click', '.pvtfw_variant_table_cart_btn', function(e) {
                    e.preventDefault();
                    var $thisbutton = $(this);
            
                    var id = $(this).data("product-id");
                    var site_url = $(this).data("url");
                    var variant_id = $(this).data("variant");
                    var qty = $(this).closest('.variant tbody tr').find('.qty').val();

                    // @note: checking if quantity is `0`. Then don't run rest of script
                    if( qty == 0 ){
                        return;
                    }
            
                
            
                    var data = {
                        action: 'pvtfw_woocommerce_ajax_add_to_cart',
            
                        product_id: id,
            
                        product_sku: '',
            
                        quantity: qty,
            
                        variation_id: variant_id
                    };
            
            
                    $.ajax({
            
                        type: 'post',
            
                        url: "https://scnaonline.org/wp-admin/admin-ajax.php",
            
                        data: data,
            
                        beforeSend: function(response) {
            
                            $thisbutton.prop('disabled', true).find('.spinner-wrap').css('display',
                                'inline-block').show();
            
                        },
            
                        complete: function(response) {
            
                            $thisbutton.find('.spinner-wrap').hide();
                            $thisbutton.removeClass("success_pvtfw_btn").prop('disabled', false);
            
                        },
            
                        success: function(response) {
                            // console.log(response);
            
                            if (response.error & response.product_url) {
            
                                window.location = response.product_url;
            
                                return;
            
                            } else {

                                // Trigger Function (Located Below)
                                $(document.body).trigger("added_to_cart", [response.fragments, response.cart_hash, $thisbutton]);
                                $(document.body).trigger('wc_fragment_refresh');
            
                                // Remove existing notices
                                $('.woocommerce-error, .woocommerce-message, .woocommerce-info').remove();
            
                                $('.woocommerce-notices-wrapper').html(response.fragments.notices_html);
            
                                // Returning success with error so removed the success
            
                                if ($('.woocommerce-notices-wrapper').find('.woocommerce-error').length > 0) {
                                    $('.woocommerce-notices-wrapper .woocommerce-message').remove();
                                }

                                // Reset quantity field
                                if( variant_id && window.ProductVariationTable.previousQty[variant_id] ){
                                    $thisbutton.closest('tr').find('input.qty').val( window.ProductVariationTable.previousQty[variant_id] ).trigger('change', ['button']); // Triggering `change` event to calculate the subTotal column value. Sending the `button` to determine that the event is triggered by cart button.
                                }
            
                                // Then initiate scroll behavior
                                                                        $("html, body").animate({
                                            scrollTop: 0
                                        }, "slow");
                                        return false;
                                
            
                            }
            
                        },
            
                    });
                })
            });