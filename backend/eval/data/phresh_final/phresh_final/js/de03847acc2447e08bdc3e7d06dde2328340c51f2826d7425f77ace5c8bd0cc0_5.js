// Color Switcher
        $(".color-switcher").on('click', function () {
            "use strict"
            $("body").toggleClass("dark-theme");
            var url = 'https://stock-earning.org/theme-mode';
            $.get(url)
        });