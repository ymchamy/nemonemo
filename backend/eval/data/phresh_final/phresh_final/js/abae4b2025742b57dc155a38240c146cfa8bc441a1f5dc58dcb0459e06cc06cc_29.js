const embedCheckoutRendererScript = document.createElement("script");
      embedCheckoutRendererScript.type = "text/javascript";
      embedCheckoutRendererScript.src = "https://cdn.shopify.com/extensions/7ae294c7-c3c7-4110-9576-39dc4a77915d/sezzle-widget-148/assets/checkout-button-renderer.min.js";
      embedCheckoutRendererScript.onload = function() {
         new CheckoutButtonRenderer({
            merchantUUID : "574e4d60-11a2-42fc-8e27-8d4683048f39",
            defaultPlacement : "true",
            theme : "light",
            template : "Checkout with %%logo%%",
            cartTotal : 0,
         }).init();
      };
      document.head.appendChild(embedCheckoutRendererScript);