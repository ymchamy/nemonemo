(function() {
  var isLoaded = false;
  function asyncLoad() {
    if (isLoaded) return;
    isLoaded = true;
    var urls = ["https:\/\/chimpstatic.com\/mcjs-connected\/js\/users\/feb6865e5292215c0ce9e4cf7\/71e2723512412302c072020c2.js?shop=blundstone.myshopify.com","\/\/cdn.shopify.com\/proxy\/27c3f6e86a0f1bf718011e43ebc968895acaf1a1cbebb0c1c584368a0085726d\/b2b-solution.bsscommerce.com\/js\/bss-b2b-cp.js?shop=blundstone.myshopify.com\u0026sp-cache-control=cHVibGljLCBtYXgtYWdlPTkwMA","\/\/app.backinstock.org\/widget\/3257_1746004164.js?category=bis\u0026v=6\u0026shop=blundstone.myshopify.com","https:\/\/shopify-widget.route.com\/shopify.widget.js?shop=blundstone.myshopify.com"];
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