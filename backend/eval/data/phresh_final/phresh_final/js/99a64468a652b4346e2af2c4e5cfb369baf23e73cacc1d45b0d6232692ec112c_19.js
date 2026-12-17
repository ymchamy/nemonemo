(function() {

// show mobile menu
    $('.mobile_menu_icon')
      .on('click', function() {
        $('#mobile_nav_card').addClass('show')
        $('#card-header').addClass('on')
      })

  // close mobile menu
      $('#mobile_nav_card .close_btn')
      .on('click', function() {
        $('#mobile_nav_card').removeClass('show')
        $('#card-header').removeClass('on')
      })
      $("#mobile_nav_card .mobile_nav_mask")
      .on('click', function() {
        $('#mobile_nav_card').removeClass('show')
        $('#card-header').removeClass('on')
      })

// Mobile terminal menu switch
    let setp = 0;
    let onlyWarpDOM = $(".only-warp");
    let onlyMenuDOM = $(".only-warp-menu");

    $(".only-ul-li>.et-menu-toggle").click(function(e) {
      e.stopPropagation();
      let onlyWarpWidth = onlyWarpDOM.width();

      if ($(this).parent().children(".panel-menu-ul").length) {
        setp++;
        e.preventDefault();
        onlyMenuDOM.css({
          left: - onlyWarpWidth * setp
        });
        $(this).parent().children(".panel-menu-ul").addClass("only-ul-show");
      }
    });
    $(".panel-menu-parent").click(function(e) {
      e.stopPropagation();
      e.preventDefault();
      let onlyWarpWidth = onlyWarpDOM.width();
      setp--;

      $(this).parent().removeClass("only-ul-show");
      onlyMenuDOM.css({
        left: - onlyWarpWidth * setp
      });
    });

    let navLen = $('#mobile_nav_card .mobile_nav_content .only-warp>.panel-menu-ul>li').length
    let navHeight = $('#mobile_nav_card .mobile_nav_content .only-warp>.panel-menu-ul>li').height() + 28
    if (navLen * navHeight <= 200) {
      $('#mobile_nav_card .mobile_nav_content oem-currency-drop').attr('position', 'bottom')
    }
  })()