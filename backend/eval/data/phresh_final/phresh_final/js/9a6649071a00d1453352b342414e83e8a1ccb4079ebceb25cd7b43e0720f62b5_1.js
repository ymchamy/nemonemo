// adds a focus border to the actual chat button when user focus's hidden chat button   
    $("#main_navigation .nav-container").delegate("*", "focus blur", function () {
        var elem = $(this);
        setTimeout(function () {
            elem.toggleClass("focused", elem.is(":focus"));
            if ($('.dropdown-toggle, .dropdown-menu li a').hasClass('focused')) {
                $('.dropdown-menu').stop(true).fadeIn("fast");
                $('.dropdown-toggle').attr('aria-expanded', 'true');
                $('.dropdown').addClass('open');
                $('b').toggleClass("caret caret-up");
            } else {
                //$('.dropdown-toggle').click();
                $('.dropdown-menu').stop(false).fadeOut("fast");
                $('.dropdown-toggle').attr('aria-expanded', 'false');
                $('.dropdown').removeClass('open');
                $('b').toggleClass("caret caret-up");
            }
        }, 0);
    });

    //functionality for 'skip navigation button' for tab keyboard only users
    $("#contentSkip").delegate("*", "focus blur", function () {
        var elem = $(this);
        setTimeout(function () {
            elem.toggleClass("focused", elem.is(":focus"));
            if ($(elem).hasClass('focused')) {
                $('#contentSkip').addClass('openedUp');
            } else {
                $('#contentSkip').removeClass('openedUp');
            }
        }, 0);
    });
    $("#contentSkip a").keyup(function (e) {
        if (e.keyCode === 13) {
            e.preventDefault();
            $("#navSkip").attr('tabindex', '0').focus();
            $("#navSkip").removeAttr("tabindex").delay(100);
        }
    });

    $(function () {
        $(".dropdown").hover(
            function () {
                $('.dropdown-menu', this).stop(true, true).fadeIn("fast");
                $(this).toggleClass('open');
                $('b', this).toggleClass("caret caret-up");
            },
            function () {
                $('.dropdown-menu', this).stop(true, true).fadeOut("fast");
                $(this).toggleClass('open');
                $('b', this).toggleClass("caret caret-up");
            }
        );
    });