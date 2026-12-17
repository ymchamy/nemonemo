function moveBannerToOuterWrap() {
    if ($(".fixedBannerTS #bannerDivbanner3").length) {
      $(".fixedBannerTS #bannerDivbanner3").appendTo("#outer-wrap");
    } else {
      setTimeout(function () {
        moveBannerToOuterWrap();
      }, 500);
    }
  }

  moveBannerToOuterWrap();