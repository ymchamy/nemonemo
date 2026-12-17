$("#currencyBox").click(function (e) {
                e.stopPropagation();
                if ($('.currency_box').hasClass('drop_currency_on')) {
                  $('.currency_box').removeClass('drop_currency_on');  
                } else {
                   $('.pop_search').removeClass('pop_search_on');
                  $('.currency_box').addClass('drop_currency_on');
                }
              });
              $('.drop_currency').click(function (e) {
                e.stopPropagation();
              });
              $(document).click(function () {
                $('.currency_box').removeClass('drop_currency_on');
              });