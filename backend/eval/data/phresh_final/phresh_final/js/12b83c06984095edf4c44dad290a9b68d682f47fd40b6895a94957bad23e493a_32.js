require(['magentoStorefrontEvents'], function (magentoStorefrontEvents) {
        if (!magentoStorefrontEvents) return;

        window.magentoStorefrontEvents = magentoStorefrontEvents;
        
        let eventForwardingContext = magentoStorefrontEvents.context.getEventForwarding() || {};
        eventForwardingContext.aep = false;
        magentoStorefrontEvents.context.setEventForwarding(eventForwardingContext);

        magentoStorefrontEvents.context.setAEP({
            imsOrgId: "",
            datastreamId: "",
            webSdkName: ""
        });

        magentoStorefrontEvents.context.setExperiencePlatformConnectorExtension({
            version: "3.3.0"
        });
    });