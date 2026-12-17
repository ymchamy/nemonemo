(function() {let blockId = 7344328;
    let blocksSize = 1;

    let options = {
      loop: blocksSize > 1,
      autoplay: false
    }

    if (blocksSize > 1) {
      options.navigation = {
        nextEl: `#swiper-button-next-${blockId}`,
        prevEl: `#swiper-button-prev-${blockId}`
      }
      options.pagination = {
        el: `#swiper-pagination-${blockId}`,
        clickable: true
      }
    }

    let sildesSwiper = new Swiper(`#swiper-${blockId}`, options);
    var block = [{"pc_image":{"src":"https:\/\/img.wpassets-gamma.com\/uploads\/153667\/cart\/resources\/20250707\/3403042b41a5535910c1ec422663d8de.jpg","alt":""},"mobile_image":{"src":"","alt":""},"position":"top-left","title":"","btn_text":"","link":{"type":0,"title":"","url":"","source_id":""},"mask":20,"mask_color":"#2C676A","text_color":"#fff","btn_color":"#000","btn_bg":"#fff","block_type":"slide-item"}];
    if(block.length){
      moi.addEvent('lazyImg', function(event) {
          if (event.params && block.findIndex(item => {
            return item.pc_image.src == event.params || item['mobile_image'].src == event.params
          }) > -1) {
            sildesSwiper.updateAutoHeight()
          }
      })
    }

    $(`#block_slides-7344328`).parent().css('margin-bottom', `80px`);
  })()