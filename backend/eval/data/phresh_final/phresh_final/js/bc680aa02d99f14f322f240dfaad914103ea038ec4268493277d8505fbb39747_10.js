var isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry/i.test(navigator.userAgent) ? true : false;
if(!isMobile) {
        var footerBottomAdjust = $('html').height() - $('#footer').offset().top + 260;
  $(document).ready(function(){
    $("#sticker").sticky({topSpacing:0,bottomSpacing: footerBottomAdjust});
  });
}