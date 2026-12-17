const embedWidgetRendererScript = document.createElement("script");
        embedWidgetRendererScript.type = "text/javascript";
        embedWidgetRendererScript.src = "https://cdn.shopify.com/extensions/7ae294c7-c3c7-4110-9576-39dc4a77915d/sezzle-widget-148/assets/widget-renderer.min.js";
        embedWidgetRendererScript.onload = function() {
          new WidgetRenderer({
              merchantUUID: "574e4d60-11a2-42fc-8e27-8d4683048f39",
              blockType: "embed"
          }).init();
        };
        document.head.appendChild(embedWidgetRendererScript);