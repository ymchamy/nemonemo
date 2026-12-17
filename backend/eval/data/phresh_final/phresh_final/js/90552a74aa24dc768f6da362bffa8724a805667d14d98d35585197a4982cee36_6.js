(function() {
  var isLoaded = false;
  function asyncLoad() {
    if (isLoaded) return;
    isLoaded = true;
    var urls = ["https:\/\/chimpstatic.com\/mcjs-connected\/js\/users\/d06f7fb9f63b9c9c0962ed3a5\/3b7bb6625bf8a9b5b39f0cf21.js?shop=infinity-cable-products.myshopify.com","https:\/\/static.klaviyo.com\/onsite\/js\/QSSuhT\/klaviyo.js?company_id=QSSuhT\u0026shop=infinity-cable-products.myshopify.com"];
    for (var i = 0; i < urls.length; i++) {
      var s = document.createElement('script');
      s.type = 'text/javascript';
      s.async = true;
      s.src = urls[i];
      var x = document.getElementsByTagName('script')[0];
      x.parentNode.insertBefore(s, x);
    }
  };
  if(window.attachEvent) {
    window.attachEvent('onload', asyncLoad);
  } else {
    window.addEventListener('load', asyncLoad, false);
  }
})();