(function(){
  var sildes_8778051 = new Swiper('#block_collection_8778051',{
      slidesPerView : 5,
      spaceBetween : 30,
      navigation: {
          nextEl: '#next_8778051',
          prevEl: '#prev_8778051',
      },
      breakpoints: {
          640: {
              slidesPerView: 2.5,
              spaceBetween: 14,
              pagination: {
                  el: '#pagination_8778051',
              },
          },
          768: {
              slidesPerView: 3,
              spaceBetween: 30,
              pagination: {
                  el: '#pagination_8778051',
              },
          }
      },
  })
})()