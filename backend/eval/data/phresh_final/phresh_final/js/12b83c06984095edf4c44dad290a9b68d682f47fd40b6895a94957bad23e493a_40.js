require([
                  "jquery",
                  "uiRegistry",
                  "mage/url"],
                  function ($, registry, urlBuilder) {
                    $(document).ready(function () {
                      if (!!getCookie('mageworx_location_id')) {
                        if (document.querySelector('.hg-sl__store__select[data-bind="' + getCookie('mageworx_location_id') + '"]')) {
                          $('.hg-sl__store__select').removeClass('active');
                          $('.hg-sl__store__select[data-bind="' + getCookie('mageworx_location_id') + '"]').addClass('active');
                        }
                      }
                      $(document).on('click', '.hg-sl__store__select', function () {
                        const locationId = (typeof $(this).attr('data-bind') !== 'undefined' && $(this).attr('data-bind').trim() !== '')
                          ? $(this).attr('data-bind')
                          : 1;
                        jQuery(".hg-sl__store__select").removeClass("active");
                        jQuery(this).addClass('active');
                                                  document.cookie = 'mageworx_location_id' + "=" + locationId + "; expires=604800; path=/";
                          triggerLocationChangeEvent(locationId);
                          closeStoreSelector();
                                                if(locationId)
                        {
                          var additional_data='';
                          if($('#find_a_store .item-container').length > 0)
                          {
                            var curr_prod_id = $("#curr_prod_id").val();
                            var str = curr_prod_id;
                            var curr_prod_id_updated = str.replaceAll("+", "**");
                            var additional_data = '&prodSku='+curr_prod_id_updated;
                          }

                          $.ajax({
                                url: 'https://www.highgrovebathrooms.com.au/highgrove_store_locator/ajax/ajax/',
                                type: 'POST',
                                isAjax: true,
                                showLoader: true,
                                data:'loc_id='+locationId+additional_data,
                                success: function (xhr, status, errorThrown) {
                                  if(xhr)
                                  {
                                    $('.set-my-locaton').html('Your store: '+xhr.name+', '+xhr.postcode);
                                    $('.set-my-locaton-mob').html(xhr.name+', '+xhr.postcode);
                                    var stock_img = "https://www.highgrovebathrooms.com.au/static/version1761814028/frontend/Ose/Responsive/en_AU/MageWorx_StoreLocator/images/svg/in-stock.svg";
                                    var out_stock_img = "https://www.highgrovebathrooms.com.au/static/version1761814028/frontend/Ose/Responsive/en_AU/MageWorx_StoreLocator/images/svg/out-of-stock.svg";
                                    jQuery('.pickup_data_stores .item-container .custom-radio .hg-sl__store__select').prop('checked', false);
                                    jQuery(".pickup_data_stores .item-container .custom-radio .hg-sl__store__select").removeClass("active");
                                    jQuery(".pickup_data_stores .item-container .custom-radio #store"+locationId).addClass('active');

                                    if($('#find_a_store .item-container').length > 0)
                                    {
                                        /*var html = '<a href="'+xhr.store_url+'">'+xhr.name+'</a><span class="places_list_item_stock_in-stock"><span class="in-stock">In Stock</span><img src="'+stock_img+'"></span><div class="places_list_address">'+xhr.address+', <b>'+xhr.postcode+'</b></div><div class="item-append mt-2"><a class="btn btn-link btn-sm py-2" href="tel:'+xhr.phone+'">'+xhr.phone+'</a><a class="btn btn-link btn-sm py-2" href="'+xhr.direction+'" target="_blank">Get Directions</a></div>'*/
                                        if(xhr.status=='1')
                                        {
                                          var statusHtml = '<span class="places_list_item_stock_in-stock"><span class="in-stock">In Stock</span><img src="'+stock_img+'"></span>';

                                          $('.box-tocart').removeClass('d-none');
                                          $('.out-of-stock-div').addClass('d-none');
                                        }
                                        else
                                        {
                                          var statusHtml = '<span class="places_list_item_stock_out-of-stock"><span class="out-of-stock">Out of Stock</span><img src="'+out_stock_img+'"></span>';
                                          $('.box-tocart').addClass('d-none');
                                          $('.out-of-stock-div').removeClass('d-none');
                                        }
                                        var html = '<a href="'+xhr.store_url+'">'+xhr.name+'</a>'+statusHtml+'<div class="places_list_address">'+xhr.address+', <b>'+xhr.postcode+'</b></div><div class="item-append mt-2"><a class="btn btn-link btn-sm py-2" href="tel:'+xhr.phone+'">'+xhr.phone+'</a><a class="btn btn-link btn-sm py-2" href="'+xhr.direction+'" target="_blank">Get Directions</a></div>'
                                        $('#find_a_store .item-container').html(html);

                                    }
                                    //send ajax request to ad product to cart
                                    let urlAddCart = urlBuilder.build("/highgrove_store_locator/cart/addtocart/");
                                    $.ajax({
                                      url: urlAddCart,
                                      type: 'POST',
                                      isAjax: true,
                                      showLoader: true,
                                      success: function (xhr, status, errorThrown) {
                                        
                                      },
                                      error: function (xhr, status, errorThrown) {
                                        console.log('Error saving product to cart.');
                                        console.log(errorThrown);
                                      }, 
                                      complete: function(data) {
                                          document.cookie = 'user_selected_product' + "= "+ "; expires=86400; path=/";
                                          document.cookie = 'user_selected_qty' + "= " + "; expires=86400; path=/";
                                          //moved from main.js
                                          if($("#category_page").val()){
                                              //if category page
                                                let r = (Math.random() + 1).toString(36).substring(7);
                                                var currentUrl = window.location.href;
                                                var url = new URL(currentUrl);
                                                url.searchParams.set("reload", r);
                                                var newUrl = url.href; 
                                                window.location.href = newUrl;
                                          }

                                          if($("#home_page").val())
                                          {
                                              //if home page
                                              location.reload();
                                          } 
                                      }
                                    });
                                    
                                  }

                                },
                                error: function (xhr, status, errorThrown) {

                                }
                              });
                        }

                    });
                  });
                });

              function triggerLocationChangeEvent(locationId) {
                const event = new CustomEvent("mageworxLocationChanges", {detail: {locationId: locationId}});
                window.dispatchEvent(event);
              }

              function closeStoreSelector() {
                  let close='';
                                    close = document.querySelector('#findInStorePopup button.close');
                  
                  if (close) {
                      close.click();
                  }
              }

              function getCookie(cname) {
                  var name = cname + "=";
                  var ca = document.cookie.split(';');
                  for(var i = 0; i < ca.length; i++) {
                      var c = ca[i];
                      while (c.charAt(0) == ' ') {
                          c = c.substring(1);
                      }
                      if (c.indexOf(name) == 0) {
                          return c.substring(name.length, c.length);
                      }
                  }
                  return "";
              }