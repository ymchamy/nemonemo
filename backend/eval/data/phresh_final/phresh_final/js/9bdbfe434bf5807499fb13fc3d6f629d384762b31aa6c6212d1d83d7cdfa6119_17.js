jQuery(document).ready(function($) {
        var winWidth = $(window).width();
        if(winWidth <= 1024 && winWidth > 800 ) {
            $('.ct-sub-menu > a.has-subMenu').one("click", false);
        }

        $('.ct-mobile-expand').click(function () {
            $(this).toggleClass('ct-menu-open');
            $(this).siblings('div.sub-menu-wrap').slideToggle(300);
        })
            
        // Hello bar Script
        $('.hello-bar .close-bar').click(function(){
           $('.hello-bar').slideUp(300);
        });    
    })