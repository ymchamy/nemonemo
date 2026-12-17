function setCookie(cname, cvalue, exdays, displayTime) {
      var d = new Date();
      d.setTime(d.getTime() + (exdays * 24 * 60 * 60 * 1000));
      var expires = "expires="+d.toUTCString();
      document.cookie = cname + "=" + cvalue + ";" + expires + ";path=/";
      document.cookie = "newsletter_display_time=" + displayTime + ";" + expires + ";path=/";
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

    var submit_newsletter = getCookie("submit_newsletter");
    var displayTime = getCookie("newsletter_display_time");
    // if($('#liveModal')) {
    //     setTimeout(function() {
    //         $('#liveModal').modal();
    //     }, 5000);
    // }
    if (displayTime < 2 && (submit_newsletter === "false" || submit_newsletter === "")) {
        displayTime++;
        /* setTimeout(function() {
            $('#surveyModal').modal();
            setCookie("submit_newsletter", false, 365, displayTime);
        }, 20000); */
        jQuery(function($) {
            $("#popup-newsletter").submit(function (e) {
                e.preventDefault();
                $.ajax({
                    url: '//vietnam.us18.list-manage.com/subscribe/post-json?u=353d79bea84aaa546cb236660&amp;id=096b99895b&c=?',
                    type: 'POST',
                    data: $('#popup-newsletter').serialize(),
                    dataType: 'jsonp',
                })
                .done(function(success) {
                    if (success.result === 'error') {
                        if (success.msg === "0 - Please enter a value") {
                            $('#error-response').show().html("Please type your email!");
                        } else {
                            $('#error-response').show().html(success.msg);
                        }
                    }
                    if (success.result === 'success') {
                        setCookie("submit_newsletter", true, 365, displayTime);
                        //$('#success-response').show().html(success.msg);
                        $('#success-response').show();
                        $('#error-response').hide().html();
                        setTimeout(function() {
                            jQuery('#surveyModal').modal('hide');
                        }, 1000);
                    }
                })
                .fail(function(error) {
                    $('#error-response').show().html(error.msg);
                })
                .always(function(complete) {
                    if (complete.result === 'error') {
                        if (complete.msg === "0 - Please enter a value") {
                            $('#error-response').show().html("Please type your email!");
                        } else {
                            $('#error-response').show().html(complete.msg);
                        }
                    }
                    if (complete.result === 'success') {
                        //$('#success-response').show().html(complete.msg);
                        $('#success-response').show();
                        $('#error-response').hide().html();
                        setTimeout(function() {
                            jQuery('#surveyModal').modal('hide');
                        }, 1000);
                    }
                });
            });
        })
    }

    jQuery(function($) {
        if($('.home-top-slider').length) {
            var swiper = new Swiper(".home-top-slider", {
                autoplay: {
                    delay: 4000,
                    disableOnInteraction: false
                },
                autoHeight: true,
                effect: "fade"
            });
        }
        
        if($('#instagram-static-more').length) {
            var idx_ig = 1;
            $('#instagram-static-more').on('click', function(e) {
                e.preventDefault();
                if($('.static-ig-group.static-ig-group-'+idx_ig).length) {
                    $('.static-ig-group.static-ig-group-'+idx_ig).fadeIn(300);
                    idx_ig++;
                }
            });
        }

        if($('.inspired-nav-v2').length) {
            $('.inspired-nav-v2 a').on('click',function(e){
                e.preventDefault();
                let id = $(this).attr('href');
                $('#inspired .inspires>div').css({
                    'display': 'none'
                });
                $('#inspired .inspires>div').removeClass('active')
                $('.inspired-nav-v2 a').removeClass('active');
                $(this).addClass('active');
                $(id).addClass('active');
                $(id).fadeIn(300);
            })
        }
        if($('.select-insprise-v2').length) {
            $('.select-insprise-v2 select').on('change',function(e){
                e.preventDefault();
                $('#inspired .inspires>div').css({
                    'display': 'none'
                });
                $('#inspired .inspires>div').removeClass('active')
                let id = $(this).val();
                $(id).addClass('active');
                $(id).fadeIn(300);
            })
        }

        $('#inspired .btn-view-more').on('click',function(e){
            e.preventDefault();
            // get current active category id
            let id = $('#inspired .inspires> div.active').attr('id')
            // get current active row number
            let row = $('#inspired .inspires> div.active').attr('data-row') *1
            row += 2
            // add class active to the next row
            $('#inspired .inspires> div.active').attr('data-row', row)
            $('#'+id + '> div.row:nth-child('+ row +')').addClass('active')
            $('#'+id + '> div.row:nth-child('+ (row + 1 )+ ')').addClass('active')
        })
    });