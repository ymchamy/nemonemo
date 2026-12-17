$(function() {
    function setNav(elem) {
      let nav = $(elem);
      let navW = $('#header-nav .container_wrapper').width() - $('#header-nav .container_wrapper .nav-logo ').width() - $('#header-nav .container_wrapper .action-icon').width() - 60
      moi.setCustomNav(nav, navW, true, () => {
    $(".custom_nav.nav_type1 > ul").css({position: "static"})

      });
    }
    $(".custom_nav.nav_type1 > ul").css({position: "relative"})
    setNav('#inline_nav_wrap .custom_nav')

    $('.mobile_search_txt').on('input', function() {
      if ($(this).val() !== '') {
        $(this).parent('form').attr('has-value', '')
      } else {
        $(this).parent('form').removeAttr('has-value')
      }
    });

    let is_sticky = '1';
    let topBarHeight = $('#top-bar')
      ? $('#top-bar').height() + 20
      : 0;
    window.addEventListener('scroll', function() {
      let pageHeight = $('#card-header').height()
      if (is_sticky) {
        setChild(pageHeight, true)
      }


      if (is_sticky && $(window).width() < 768) {
        if ($(window).scrollTop() > topBarHeight) {
          $('.mobile_search_wrap').addClass('isHidden')
          $('.mobile_search_icon').addClass('show')
        } else {
          $('.mobile_search_wrap').removeClass('isHidden')
          $('.mobile_search_icon').removeClass('show')
        }
      }

    })
    $('.mobile_search_icon').on('click', function() {
      $('.mobile_search_wrap').removeClass('isHidden')
    })

    function setChild(pageHeight, is_sticky = false) {
      let topSet = pageHeight - $(window).scrollTop()

    }



  })