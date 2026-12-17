var mySwiper = new Swiper ('#basic-swiper', {
 	slidesPerView: "auto", 
  centeredSlides: true,
  slidesPerGroup: 1,
  grabCursor:true,
  a11y: false,
  spaceBetween: 28,
  allowTouchMove: true,
  loop: true,
  pagination: {
       el: '.vertical-slider-pagination',
       
       clickable: true,
     },
    
   navigation: {
          nextEl: "#thumb-arrow-next-slide",
          prevEl: "#thumb-arrow-prev-slide",
        },
     breakpoints: {
      0: { /* when window >=0px - webflow mobile landscape/portriat */
          slidesPerView: 1.0,
         slidesPerGroup:1,
        spaceBetween: 0,
      },
          480: { /* when window >=0px - webflow mobile landscape/portriat */
          slidesPerView: 1.0,
         slidesPerGroup:1,
        spaceBetween: 0,
      },
      767: { /* when window >= 767px - webflow tablet */
            slidesPerView: 1.2,
         slidesPerGroup:1,
        spaceBetween: 20,
      },
      992: { /* when window >= 988px - webflow desktop */
         slidesPerView: 1.4,
         slidesPerGroup:1,
        spaceBetween: 25,
      },
       
       1420: { /* when window >= 988px - webflow desktop */
         slidesPerView: 1.49,
         slidesPerGroup:1,
        spaceBetween: 28,
      },
       1920: { /* when window >= 988px - webflow desktop */
         slidesPerView: 1.8,
         slidesPerGroup:1,
        spaceBetween: 28,
      }
    },
      });