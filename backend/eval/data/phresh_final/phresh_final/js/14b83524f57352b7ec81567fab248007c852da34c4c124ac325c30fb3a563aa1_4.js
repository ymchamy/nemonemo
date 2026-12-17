(function($){
    var clipboard = new Clipboard('.copy-button');//clipboardで使う要素を指定
    clipboard.on('success', function(e) {
      // console.info('Action:', e.action);
      // console.info('Text:', e.text);
      // console.info('Trigger:', e.trigger);
      $('.copy-info').fadeIn(500).delay(1000).fadeOut(500);

      e.clearSelection();
    });
  })(jQuery);