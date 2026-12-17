// First Swiper instance for .swiper-container
  var swiper = new Swiper('.swiper-container', {
    slidesPerView: 'auto',
    spaceBetween: 2,
    loop: true,
    autoplay: {
      delay: 0, 
      disableOnInteraction: false,
    },
    speed: 1800,
    loopAdditionalSlides: 1,
    grabCursor: true,
  });

  // Enhanced VOD Movies Swiper with smooth continuous scrolling
  var swiper2 = new Swiper('.swiper2-container', {
    slidesPerView: 'auto',
    spaceBetween: 5,
    loop: true,
    centeredSlides: false,
    autoplay: {
      delay: 0,
      disableOnInteraction: false,
      pauseOnMouseEnter: true,
    },
    speed: 3000,
    loopAdditionalSlides: 3,
    grabCursor: true,
    freeMode: false,
    allowTouchMove: true,
    breakpoints: {
      320: {
        slidesPerView: 1.2,
        spaceBetween: 5
      },
      640: {
        slidesPerView: 2.5,
        spaceBetween: 5
      },
      768: {
        slidesPerView: 3.5,
        spaceBetween: 5
      },
      1024: {
        slidesPerView: 4.5,
        spaceBetween: 5
      }
    },
    on: {
      init: function() {
        // Ensure smooth continuous movement
        this.autoplay.start();
      }
    }
  });
  
  // Add pause on hover functionality
  document.querySelector('.swiper2-container').addEventListener('mouseenter', function() {
    swiper2.autoplay.stop();
  });
  
  document.querySelector('.swiper2-container').addEventListener('mouseleave', function() {
    swiper2.autoplay.start();
  });