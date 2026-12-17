require(['magentoStorefrontEvents'], function (magentoStorefrontEvents) {
        if(!magentoStorefrontEvents) return;
        
        magentoStorefrontEvents.context.setPage({
            pageType: "Category"
        });
        magentoStorefrontEvents.context.setContext("pageExtended", {
            action: "category-view"
        });
        magentoStorefrontEvents.context.setCategory({"name":"VANITIES","urlKey":"vanities","urlPath":"vanities"});
    });