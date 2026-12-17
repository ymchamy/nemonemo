var slots = [];
    var slot;
    
    var headerBiddingSlots = [];
    var nonHeaderBiddingSlots = [];
          

    var cX = cX || {}; cX.callQueue = cX.callQueue || [];
    cX.callQueue.push(['getSegments',{
      persistedQueryId: "4b0ec19b287c7b8f8c422a414f8ee67eae574cb3",
      siteGroupIds: ["1138579300272118627"],
      callback: function (segments) {
        var ids = [];
        var onlyContextualIds = [];

        cX.Array.forEach(segments, function (cxTypedSegment, index) {
          if (cxTypedSegment.type === "contextual") {
            onlyContextualIds.push(cxTypedSegment.id);
          } else {
            ids.push(cxTypedSegment.id);
          }
        });
        if (typeof window.localStorage === 'object' && typeof window.localStorage.getItem === 'function') {
          localStorage.setItem("cxSegments", ids.join(","));
          localStorage.setItem("cxContext", onlyContextualIds.join(","));
        }
      }
    }]);
    function getUserSegmentIdsLocal() {
      var segments = [];
      if (typeof window.localStorage === 'object' && typeof window.localStorage.getItem === 'function' && localStorage.getItem("cxSegments") !== null && localStorage.getItem("cxSegments").length > 0) {
        segments = localStorage.getItem("cxSegments").split(',');
      }
      return segments;
    }
    function getContextualSegmentIdsLocal() {
      var segments = [];
      if (typeof window.localStorage === 'object' && typeof window.localStorage.getItem === 'function' && localStorage.getItem("cxContext") !== null && localStorage.getItem("cxContext").length > 0) {
        segments = localStorage.getItem("cxContext").split(',');
      }
      return segments;
    }

    _queueAdFn(function() {
      
      [{"type":"Reward_Front","isMobileAd":false},{"type":"Mobile_Reward_Front","isMobileAd":true}].filter(function(item) {
        return _isMobile ? item.isMobileAd : !item.isMobileAd;
      }).forEach(function(item) {
        var slot = googletag.defineOutOfPageSlot('/6974/zak2/'.concat(item.type), 'div-gpt-ad-'.concat(item.type));
        slot.addService(googletag.pubads());
        nonHeaderBiddingSlots.push(slot);
      });

      var slotItems = [{"type":"Billboard","biddingEnabled":true,"sizes":[[1,1],[728,90],[970,250]],"setCollapseEmptyDivArgs":[false,false],"priority":10},{"type":"Mobile_banner_1","biddingEnabled":true,"sizes":[[1,1],[320,50],[320,100],[320,180]],"isMobileAd":true,"priority":10},{"type":"Rec_1st","biddingEnabled":true,"sizes":[[300,250],[336,280],[160,600],[300,600]],"priority":20},{"type":"Mobile_Rec_1st","biddingEnabled":true,"sizes":[[300,250],[300,600],[336,280]],"isMobileAd":true,"sizeMappings":[[[336,280],[[300,250],[300,600],[336,280]]],[[0,0],[[300,250],[300,600]]]],"apsVideoEnabled":true,"priority":20},{"type":"Mobile_RichAd","biddingEnabled":true,"sizes":[[1,1],[320,50],[320,100]],"isMobileAd":true,"priority":30},{"type":"RichAd","biddingEnabled":true,"sizes":[[1,1],[728,90]],"priority":30},{"type":"Rec_Article","biddingEnabled":true,"sizes":[[300,250],[336,280]],"apsVideoEnabled":true,"priority":50},{"type":"Rec_2nd","biddingEnabled":true,"sizes":[[300,250],[336,280],[160,600],[300,600]],"priority":60},{"type":"Mobile_Rec_2nd","biddingEnabled":true,"sizes":[[300,250],[336,280]],"isMobileAd":true,"sizeMappings":[[[336,280],[[300,250],[336,280]]],[[0,0],[[300,250]]]]},{"type":"Mobile_Rec_3rd","biddingEnabled":true,"sizes":[[300,250],[336,280]],"isMobileAd":true,"sizeMappings":[[[336,280],[[300,250],[336,280]]],[[0,0],[[300,250]]]]},{"type":"Mobile_Rec_4th","biddingEnabled":true,"sizes":[[300,250],[336,280],[160,600],[300,600]],"isMobileAd":true,"sizeMappings":[[[336,280],[[300,250],[336,280],[160,600],[300,600]]],[[0,0],[[300,250],[160,600],[300,600]]]]},{"type":"Mobile_Rec_5th","biddingEnabled":true,"sizes":[[300,250],[336,280],[160,600],[300,600]],"isMobileAd":true,"sizeMappings":[[[336,280],[[300,250],[336,280],[160,600],[300,600]]],[[0,0],[[300,250],[160,600],[300,600]]]]},{"type":"Mobile_Rec_6th","biddingEnabled":true,"sizes":[[300,250],[336,280],[160,600],[300,600]],"isMobileAd":true,"sizeMappings":[[[336,280],[[300,250],[336,280],[160,600],[300,600]]],[[0,0],[[300,250],[160,600],[300,600]]]]},{"type":"Rec_Center_1st_L","biddingEnabled":true,"sizes":[[300,250],[336,280]]},{"type":"Rec_Center_1st_R","biddingEnabled":true,"sizes":[[300,250],[336,280]]},{"type":"Rec_Center_2nd_L","biddingEnabled":true,"sizes":[[300,250],[336,280]]},{"type":"Rec_Center_2nd_R","biddingEnabled":true,"sizes":[[300,250],[336,280]]},{"type":"Rec_3rd","biddingEnabled":true,"sizes":[[300,250],[336,280],[160,600],[300,600]]}];
      slotItems
        .filter(function(item) {
          return _isMobile ? item.isMobileAd : !item.isMobileAd;
        })
        .forEach(function(item) {
          var elementId = "div-gpt-ad-".concat(item.type);
          if (item.isInfinityAd) elementId += item.infinityId;
          slot = googletag.defineSlot("/6974/zak2/".concat(item.type), item.sizes, elementId);

          if (item.sizeMappings) {
            var slotSizeMappings = item.sizeMappings;
            var sizeMappingBuilder = googletag.sizeMapping();
            slotSizeMappings.forEach(function (mapping) {
              sizeMappingBuilder.addSize(mapping[0], mapping[1]);
            });
            slot.defineSizeMapping(sizeMappingBuilder.build());
          }
          if (item.setCollapseEmptyDivArgs) {
            var args = item.setCollapseEmptyDivArgs;
            if (args.length) {
              slot.setCollapseEmptyDiv(args[0], args[1]);
            }
          }
          if (item.isInfinityAd) {
            slot.setConfig({ targeting: { infinity_id: [item.infinityId] } });
          }
          slot.addService(googletag.pubads());

          
          if (item.biddingEnabled) {
            headerBiddingSlots.push( slot );
          } else {
            nonHeaderBiddingSlots.push( slot );
          }
              
          slots.push(slot);
        });

      window._demandManagerOption = {
        gptKv: { "genre": ["entertainment","article","p:1"],
"article_id": ["F3GEDNVB2JFUNIC5ZB764OWHAM"],
"pbjs-type": ["dm"],
"CxSegments": getUserSegmentIdsLocal(),
"CxContext": getContextualSegmentIdsLocal() }
      };
      googletag.setConfig({ targeting: { "genre": ["entertainment","article","p:1"] } });
googletag.setConfig({ targeting: { "article_id": ["F3GEDNVB2JFUNIC5ZB764OWHAM"] } });
googletag.setConfig({ targeting: { "pbjs-type": ["dm"] } });
googletag.setConfig({ targeting: { "CxSegments": getUserSegmentIdsLocal() } });
googletag.setConfig({ targeting: { "CxContext": getContextualSegmentIdsLocal() } });
      if ("cookieDeprecationLabel" in navigator) {
        navigator.cookieDeprecationLabel.getValue().then((label) => {
          googletag.setConfig({ targeting: { chrome_label: label } });
        });
      }
    
      if (window.__said) googletag.pubads().setPublisherProvidedId(window.__said);

      
      googletag.pubads().disableInitialLoad();
            
      googletag.pubads().enableSingleRequest();
      googletag.pubads().collapseEmptyDivs();
      googletag.enableServices();

      
      
    googletag.pubads().addEventListener("slotRenderEnded", function(event) {
      if (event.slot && (_isMobile ? /Mobile_RichAd/i : /^(?!.*Mobile).*RichAd/i).test(event.slot.getAdUnitPath())) {
        if (!event.isEmpty && event.size && event.size[0] !== 1) {
          var button = document.getElementById("gCloseButton--" + (_isMobile ? "mobile" : "desktop"));
          if (button) {
            button.style.display = "block";
          };
        }
      }
    });
  

      if (nonHeaderBiddingSlots.length > 0) {
        googletag.pubads().refresh(nonHeaderBiddingSlots);
      }

      if (headerBiddingSlots.length > 0) {
        _fetchHeaderBids(headerBiddingSlots);
      }
            
    });