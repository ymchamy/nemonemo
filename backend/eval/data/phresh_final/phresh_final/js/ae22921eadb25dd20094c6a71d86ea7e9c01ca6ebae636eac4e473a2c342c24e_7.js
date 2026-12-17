if ($(window).width() < 768) {
        $('.nav-item-down-menu li').click(function () {
            $(this).addClass('active')
            $(this).parent().siblings('ul').find('li').removeClass('active')
        })
        $('.nav-item').click(function () {
            if ($(this).children().hasClass('nav-item-down-menu')) {
                $('.mobile-menu').css('overflow', 'hidden')
                $('.nav-item-down-menu').css('height', `${window.innerHeight}px`)
            }
        })
    }
    $('.back').click(function (event) {
        $('.mobile-menu,.nav-item-down-menu').removeAttr('style')
        $(this).parents(".nav-item").removeClass('active')
        $(this).parent(".nav-item-down-menu").removeClass('nav-item-down-menu--show')
        event.stopPropagation()
        event.preventDefault()
    })