$(document).ready(function() {
		$(".fancybox").fancybox({
    openEffect  : 'elastic',
    closeEffect : 'elastic',
    helpers: {
      title : {
        type : 'inside' // 'float', 'inside', 'outside' or 'over'
      }
    }
	});
	$(".fancyboxpdf").fancybox({
    openEffect  : 'fade',
    closeEffect : 'fade',
    openSpeed   : 'slow',
    closeSpeed  : 'slow',
    iframe : {
        preload: false
    },
    helpers: {
      title : {
        type : 'inside' // 'float', 'inside', 'outside' or 'over'
      }
    }
	});
	});