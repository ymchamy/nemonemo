(function() {
  var isLoaded = false;
  function asyncLoad() {
    if (isLoaded) return;
    isLoaded = true;
    var urls = ["\/\/code.tidio.co\/dkbugepfqyepmimylufwv1gsng3adkpu.js?shop=dynamic-brands-rva.myshopify.com","\/\/cdn.shopify.com\/proxy\/975ddb87999860f501760bce4fe567743d1d5366e075c00a747d8289e8f48993\/api.goaffpro.com\/loader.js?shop=dynamic-brands-rva.myshopify.com\u0026sp-cache-control=cHVibGljLCBtYXgtYWdlPTkwMA","https:\/\/d23dclunsivw3h.cloudfront.net\/redirect-app.js?shop=dynamic-brands-rva.myshopify.com"];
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