$(document).on('click', '.search-box .icon-search_lined_01', function (e) {
        var search_keyword = $(this).parent().find('input').val();
        var type = $(this).data("type")
        var val = parseInt($(this).data("type")) == 2 ? ($(this).parent().siblings('.search-select').find('option:selected').val()) : '';
        window.location = `/search?keyword=${search_keyword}&sort=&type=${type}&val=${val}`
        $(this).siblings('form').action = `/search?keyword=${search_keyword}&sort=&type=${type}&val=${val}`
    });
    $('.search-form input').bind('keydown', function (event) {
        if (event.keyCode == "13") {
            $(this).parent('form').siblings('.search-box .icon-search_lined_01').click()
            return false;
        }

    });
    $('.search-select select').change(function () {
        var val = $('.search-select').find('option:selected').data('tag')
        $('.search-select').find('label').text(val)
    })