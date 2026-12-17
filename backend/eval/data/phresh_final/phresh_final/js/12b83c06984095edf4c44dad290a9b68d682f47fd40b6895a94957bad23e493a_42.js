require(["jquery"], function ($) {
        $(document).ready(function () {
            $('#list-tab').on('click', function(e) {
                $("#load_map_here").removeClass('active show');
                $(".list-all").addClass('active show');
                $("#locationPopup .mw-sl__stores__wrapper").removeClass('h-100');
            });
            $('#profile-tab').on('click', function(e) {
                $("#locationPopup .mw-sl__stores__wrapper").addClass('h-100')
            });
        });
    });