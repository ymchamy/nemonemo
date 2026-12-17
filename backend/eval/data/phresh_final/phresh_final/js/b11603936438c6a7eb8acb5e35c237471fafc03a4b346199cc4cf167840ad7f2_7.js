(function() {
  var isLoaded = false;
  function asyncLoad() {
    if (isLoaded) return;
    isLoaded = true;
    var urls = ["https:\/\/chimpstatic.com\/mcjs-connected\/js\/users\/72132164a4\/2d48a6412a993c1e1e28dcb05.js?shop=fatshackvintage.myshopify.com","https:\/\/sdks.automizely.com\/conversions\/v1\/conversions.js?app_connection_id=ff8ef62d2c5c421f8d79759419bd7621\u0026mapped_org_id=5830850f03158f989ad30d7982f368cf_v1\u0026shop=fatshackvintage.myshopify.com","\/\/swymv3starter-01.azureedge.net\/code\/swym-shopify.js?shop=fatshackvintage.myshopify.com","\/\/swymv3starter-01.azureedge.net\/code\/swym_fb_pixel.js?shop=fatshackvintage.myshopify.com","https:\/\/cdn.pushowl.com\/latest\/sdks\/pushowl-shopify.js?subdomain=fatshackvintage\u0026environment=production\u0026guid=9ef6ac6d-62dc-4fbf-9798-8fe72f9340c2\u0026shop=fatshackvintage.myshopify.com"];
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