"undefined" === typeof _trfq && (window._trfq = []);
    
    
    const UAWAnalytics = (function() {
      const InteractiveType = {"ActionTaken":"action_taken","Button":"btn","Checkbox":"checkbox","Dropdown":"dropdown","Input":"input","Link":"link","Tooltip":"tooltip","Viewable":"viewable"};
      const ErrorCode = {"Failed":"failed","FailedToDisplay":"failed_to_display","NoValidAdDecisions":"no_valid_ad_decisions","NothingToDisplay":"nothing_to_display"};
      const Interaction = {"Click":"click","Change":"change","Check":"check","Truncate":"truncate","UnCheck":"uncheck","Select":"select","Error":"error","Impression":"impression"};
      const getExpEvent = function getExpEvent(eid, interaction) {
    return {
        schema: 'add_event',
        version: 'v1',
        data: {
            eid: eid,
            type: interaction
        }
    };
};
      const convertToTrafficLiteEvent = function convertToTrafficLiteEvent(event) {
    return ['cmdLogEvent', event.data.type, event.data.eid, event.properties];
};
      const triggerEvents = function triggerEvents() {
    var events = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        events[_i] = arguments[_i];
    }
    if (typeof window !== 'undefined') {
        for (var _a = 0, events_1 = events; _a < events_1.length; _a++) {
            var e = events_1[_a];
            if (window._trfq) {
                (window._trfq || []).push(convertToTrafficLiteEvent(e));
            }
            else {
                (window._expDataLayer || []).push(e);
            }
        }
    }
};

      return {
        Interaction,
        getExpEvent,
        convertToTrafficLiteEvent,
        triggerEvents
      };
    })();
  

    const placements = document.querySelectorAll('.placement-container');
    if (placements && placements.length) {
      placements.forEach(function (placement) {
        const impressionId = placement.getAttribute('data-impressionid');
        const baseEID = "ads.adPlacementKey_gd-wam-pos1.omsId_baseline/psName_WAM_BANNER_V1/impressionId_" + impressionId;
        
        const onClick = function(eid) {
            UAWAnalytics.triggerEvents(UAWAnalytics.getExpEvent(eid, UAWAnalytics.Interaction.Click));
          };

        const onImpression = function() {
            UAWAnalytics.triggerEvents(UAWAnalytics.getExpEvent(baseEID, UAWAnalytics.Interaction.Impression));
          };

        // Track clicks
        placement.addEventListener('click', function (e) {
          const eidElement = e.target.closest('[data-eid]');
          if (eidElement) {
            onClick(eidElement.getAttribute('data-eid'));
          }
        });

        // Use Intersection Observer API for visibility detection and impression tracking
        if ('IntersectionObserver' in window) {
          const observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                onImpression();
                observer.disconnect();
              }
            });
          }, { rootMargin: '100px 0px' });
          observer.observe(placement);
        } else {
          // Fallback for browsers that do not support Intersection Observer
          const checkVisibility = function () {
            const rect = placement.getBoundingClientRect();
            if (rect.top < window.innerHeight && rect.bottom > 0) {
              onImpression();
              window.removeEventListener('scroll', checkVisibility);
            }
            window.removeEventListener('scroll', checkVisibility);
          }
          window.addEventListener('scroll', checkVisibility);
          checkVisibility();
        }
      });
    }