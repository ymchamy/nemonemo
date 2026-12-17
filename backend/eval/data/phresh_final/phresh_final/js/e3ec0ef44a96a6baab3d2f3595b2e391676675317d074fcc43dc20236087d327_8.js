(function() {
  var isLoaded = false;
  function asyncLoad() {
    if (isLoaded) return;
    isLoaded = true;
    var urls = ["https:\/\/chimpstatic.com\/mcjs-connected\/js\/users\/69c66882e2d5050c2f0fd0420\/a34b5fbf411a8b205a65ec222.js?shop=hawken-support-and-protective-care.myshopify.com","https:\/\/upsells.boldapps.net\/v2_ui\/js\/UpsellTracker.js?shop=hawken-support-and-protective-care.myshopify.com","https:\/\/upsells.boldapps.net\/v2_ui\/js\/upsell.js?shop=hawken-support-and-protective-care.myshopify.com","https:\/\/www.fontman.in\/static\/js\/font-man-app.js?shop=hawken-support-and-protective-care.myshopify.com","https:\/\/api.omegatheme.com\/facebook-chat\/facebook-chat.js?v=1643530676\u0026shop=hawken-support-and-protective-care.myshopify.com","https:\/\/cdn.attn.tv\/outdoorboiler\/dtag.js?shop=hawken-support-and-protective-care.myshopify.com","https:\/\/app.marsello.com\/Portal\/Custom\/ScriptToInstall\/5cd1b638811f9e0e2c70c7f4?aProvId=5cd1b25c811f9e27b47ae52e\u0026shop=hawken-support-and-protective-care.myshopify.com","https:\/\/static.klaviyo.com\/onsite\/js\/QXqb8p\/klaviyo.js?company_id=QXqb8p\u0026shop=hawken-support-and-protective-care.myshopify.com","https:\/\/cdn.enhencer.com\/scripts\/shopify_v2.js?token=67cf2d69ff90d232024bbf61\u0026shop=hawken-support-and-protective-care.myshopify.com","https:\/\/cdn.enhencer.com\/scripts\/shopify_v2.js?token=67cf2d69ff90d232024bbf61\u0026shop=hawken-support-and-protective-care.myshopify.com","https:\/\/wholesale.good-apps.co\/storage\/js\/goodpa_wholesale-hawken-support-and-protective-care.myshopify.com.js?ver=30\u0026shop=hawken-support-and-protective-care.myshopify.com"];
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