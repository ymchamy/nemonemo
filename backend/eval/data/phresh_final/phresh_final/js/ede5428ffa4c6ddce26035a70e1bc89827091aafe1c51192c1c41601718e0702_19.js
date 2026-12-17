$(function() {
  var sildesSwiper = new Swiper('.swiper-carousel-8776589', {
      
      watchOverflow: true,
      autoplay:false,
	  
      autoHeight: true,
	  
      
  })
	var block = [{"pc_image":{"src":"https:\/\/www.onlinmart.com\/wp-content\/agdgbzd\/uploads\/176035\/cart\/resources\/20251015\/6a19da406b58fa3ca36d257fef74426e.jpg","alt":""},"mobile-image":{"src":"","alt":""},"position":"center","title_color":"#fff","title":"","subtitle":"","link":{"type":2,"url":"\/collections\/fabric-sofa","source_id":195866,"title":"Fabric Sofa"},"button_text":"","button_background_color":"rgba(29,31,33,1)","button_font_color":"#fff","mask":0,"mask_color":"#000","block_type":"slide-item"}];
  if(block.length){
    moi.addEvent('lazyImg', function(event) {
        if (event.params && block.findIndex(item => {
          return event.params.includes(item.pc_image.src) || event.params.includes(item['mobile-image'].src)
        }) > -1) {
          sildesSwiper.updateAutoHeight()
        }
    })
  }
})