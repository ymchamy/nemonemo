jQuery.noConflict();
  jQuery(document).ready(function(){

  jQuery(".centered").slick({
    centerMode: false,
    centerPadding: "0px",
    slidesToShow: 3,
    infinite: true,
    arrows: true,
    autoplay: false,
    responsive: [
      {
        breakpoint: 1395,
        settings: {
          arrows: true,
          centerMode: false,
          centerPadding: "0px",
          slidesToShow: 2
        }
      },
      {
      breakpoint: 996,
      settings: {
          arrows: true,
          centerMode: false,
          centerPadding: "0px",
          slidesToShow: 1
        }
      }
    ]
  });

  // Make LEFT and RIGHT slides - i.e. not centered
  // clickable - i.e. Go to PREVIOUS and NEXT
  // slides respectively.
  jQuery(".centered").on("click", ".slick-slide", function(e) {
  e.stopPropagation();
  var index = jQuery(this).data("slick-index");
    if (jQuery(".centered").slick("slickCurrentSlide") !== index) {
      jQuery(".centered").slick("slickGoTo", index);
    }
  });

  // Remove class FOUC
  // --> Flash Of Unstyled Content <-- from Carousel when // web page is loaded.
  jQuery(function() {
    jQuery('.no-fouc').removeClass('no-fouc');
  });
});