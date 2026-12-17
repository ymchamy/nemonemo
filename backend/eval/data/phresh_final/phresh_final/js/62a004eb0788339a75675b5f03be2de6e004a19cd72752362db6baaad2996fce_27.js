$(function () {
            document.cookie = "responsiveGhost=0; path=/";
        });
        $(window).on("load", function () {
            $('body').addClass('doneLoading').removeClass('hideContent');

            if ($('#404Content').length > 0)
                $('div#bodyWrapper').css('padding', '0px');
        });