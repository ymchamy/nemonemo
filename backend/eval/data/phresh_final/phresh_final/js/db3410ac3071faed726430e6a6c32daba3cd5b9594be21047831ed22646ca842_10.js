//  onclick="writeAlertCookie('myCookie','myalert',24);"
    function writeAlertCookie(key, value, hours) {
        var date = new Date();

        // Get milliseconds at current time plus number of hours*60 minutes*60 seconds* 1000 milliseconds
        date.setTime(+ date + (hours * 3600000)); //60 * 60 * 1000

        window.document.cookie = key + "=" + value + "; expires=" + date.toGMTString() + "; path=/;SameSite=Lax";

        $(".system-alert").hide();
        $('body').removeClass('sticky-system-alert');

        return value;
    };

    function getCookie(name) {
        var nameEQ = name + "=";
        var ca = document.cookie.split(';');
        for (var i = 0; i < ca.length; i++) {
            var c = ca[i];
            while (c.charAt(0) == ' ') c = c.substring(1, c.length);
            if (c.indexOf(nameEQ) == 0) return c.substring(nameEQ.length, c.length);
        }
        return null;
    }

    $(document).ready(function () {        

        var cookiesval = getCookie("myCookie");
        // alert(cookiesval);
        // Delete cookie manully
        // writeAlertCookie("myCookie", "myalert", 0);

        //if (cookiesval == null) {
        //    $(".system-alert").show();
        //    $('body').addClass('sticky-system-alert');   
        //} else {
        //    $(".system-alert").hide();
        //    $('body').removeClass('sticky-system-alert');
        //}

        if ($(".HFSystemAlert").val() != "" && cookiesval == null) {
             $(".system-alert").show();
             $('body').addClass('sticky-system-alert');   

            //$(window).scroll(function (e) {
            //    var $el = $('.system-alert');
            //    var isPositionFixed = ($el.css('position') == 'fixed');
            //    if ($(this).scrollTop() > 0 && !isPositionFixed) {
            //        $el.css({ 'position': 'fixed', 'top': '0px' });
            //        //$(".sub-section-nav").css('top', "107px");
            //        //$(".sub-section-nav.stick").css('top', "107px");

            //        $("header").css('top', "56px");
            //        $("nav").css('top', "139px");
                  
            //    }
            //    if ($(this).scrollTop() < 0 && isPositionFixed) {
            //        $el.css({ 'position': 'static', 'top': '0px' });
            //        //$(".sub-section-nav").css('top', "107px");
            //        //$(".sub-section-nav.stick").css('top', "107px");

            //        $("header").css('top', "56px");
            //        $("nav").css('top', "139px");                    
            //    }

            //    $(".subnav1").css('top', "56px");
            //    //$(".sub-section-nav.stick").css('top', "107px");            
              
            //});

            //$(".available-points").css('padding-top', "56px"); 
            //$(".subhead").css('top', "56px"); 
            //$(".sub-section-nav").css('top', "-9px");
            //$(".sub-section-nav").css('z-index', "7");
            //$(".reservation.fullpage").css('margin-top', "55px");

            //$(".banner-cards").css('top', "56px");
            //$(".system-alert").show();
            //$('body').addClass('sticky-system-alert');   

          //  alert(window.innerWidth);
           // if (window.innerWidth < 767) {
           //     $("header").css('top', "56px");
           //     $(".subhead").css('top', "0"); 
           // }
           //if (window.innerWidth > 767 & window.innerHeight < 1024) {
           //     $(window).resize(function () {
           //     var height = $(window).height();
           //     var width = $(window).width();
           //     console.log('width is : ' + width);
           //     console.log('height is : ' + height);
           //     if (height > width)
           //     {
           //          $("header").css('margin-top', "25px");
           //     }
           //     if (height < width)
           //     {
           //          $("header").css('margin-top', "0");
           //     } 
           // });
           // }
           // if (window.innerWidth > 1024 & window.innerHeight < 1366) {
           //     $(window).resize(function () {
           //     var height = $(window).height();
           //     var width = $(window).width();
           //     console.log('width is : ' + width);
           //     console.log('height is : ' + height);
           //     if (height > width)
           //     {
           //          $("header").css('margin-top', "0");
           //     }
           //     if (height < width)
           //     {
           //          $("header").css('margin-top', "0");
           //     } 
           // });
           // }
        } else {
        
            $(".system-alert").hide();
           // $('body').removeClass('sticky-system-alert');
        }
    });