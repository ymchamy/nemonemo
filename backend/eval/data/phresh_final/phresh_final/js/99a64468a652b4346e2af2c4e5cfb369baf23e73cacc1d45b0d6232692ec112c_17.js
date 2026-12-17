(function() {
    $("#cart_icon").click(function() {
      window.shopMiniCart();
    });

    $(".minicart .close_btn").click(function() {
      $(".minicart").removeClass("minicart_on");
    });
    $(".minicart").click(function() {
      $(".minicart").removeClass("minicart_on");
    });
    $(".minicart_wrapper").click(function(e) {
      e.stopPropagation();
    });
    addCartNum();
  })()