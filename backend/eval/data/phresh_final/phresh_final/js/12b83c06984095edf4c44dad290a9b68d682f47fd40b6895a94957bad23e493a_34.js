require(['magentoStorefrontEvents'], function (magentoStorefrontEvents) {
        if (!magentoStorefrontEvents) return;
        
        magentoStorefrontEvents.context.setSearchExtension({
            version: "4.4.1"
        });
    });