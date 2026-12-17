var pbjs = pbjs || {};
                pbjs.que = pbjs.que || [];

                (function() {
                  var failSafeTimeout = 2000;
                  var apsSlots = [{"slotID":"div-gpt-ad-Billboard","slotName":"/6974/zak2/Billboard","sizes":[[1,1],[728,90],[970,250]]},{"slotID":"div-gpt-ad-Mobile_banner_1","slotName":"/6974/zak2/Mobile_banner_1","isMobileAd":true,"sizes":[[1,1],[320,50],[320,100],[320,180]]},{"slotID":"div-gpt-ad-Rec_1st","slotName":"/6974/zak2/Rec_1st","sizes":[[300,250],[336,280],[160,600],[300,600]]},{"slotID":"div-gpt-ad-Mobile_Rec_1st","slotName":"/6974/zak2/Mobile_Rec_1st","isMobileAd":true,"mediaType":"multi-format","multiFormatProperties":{"display":{"sizes":[[300,250],[300,600],[336,280]]},"video":{"sizes":[[300,250]]}}},{"slotID":"div-gpt-ad-Mobile_RichAd","slotName":"/6974/zak2/Mobile_RichAd","isMobileAd":true,"sizes":[[1,1],[320,50],[320,100]]},{"slotID":"div-gpt-ad-RichAd","slotName":"/6974/zak2/RichAd","sizes":[[1,1],[728,90]]},{"slotID":"div-gpt-ad-Rec_Article","slotName":"/6974/zak2/Rec_Article","mediaType":"multi-format","multiFormatProperties":{"display":{"sizes":[[300,250],[336,280]]},"video":{"sizes":[[300,250]]}}},{"slotID":"div-gpt-ad-Rec_2nd","slotName":"/6974/zak2/Rec_2nd","sizes":[[300,250],[336,280],[160,600],[300,600]]},{"slotID":"div-gpt-ad-Mobile_Rec_2nd","slotName":"/6974/zak2/Mobile_Rec_2nd","isMobileAd":true,"sizes":[[300,250],[336,280]]},{"slotID":"div-gpt-ad-Mobile_Rec_3rd","slotName":"/6974/zak2/Mobile_Rec_3rd","isMobileAd":true,"sizes":[[300,250],[336,280]]},{"slotID":"div-gpt-ad-Mobile_Rec_4th","slotName":"/6974/zak2/Mobile_Rec_4th","isMobileAd":true,"sizes":[[300,250],[336,280],[160,600],[300,600]]},{"slotID":"div-gpt-ad-Mobile_Rec_5th","slotName":"/6974/zak2/Mobile_Rec_5th","isMobileAd":true,"sizes":[[300,250],[336,280],[160,600],[300,600]]},{"slotID":"div-gpt-ad-Mobile_Rec_6th","slotName":"/6974/zak2/Mobile_Rec_6th","isMobileAd":true,"sizes":[[300,250],[336,280],[160,600],[300,600]]},{"slotID":"div-gpt-ad-Rec_Center_1st_L","slotName":"/6974/zak2/Rec_Center_1st_L","sizes":[[300,250],[336,280]]},{"slotID":"div-gpt-ad-Rec_Center_1st_R","slotName":"/6974/zak2/Rec_Center_1st_R","sizes":[[300,250],[336,280]]},{"slotID":"div-gpt-ad-Rec_Center_2nd_L","slotName":"/6974/zak2/Rec_Center_2nd_L","sizes":[[300,250],[336,280]]},{"slotID":"div-gpt-ad-Rec_Center_2nd_R","slotName":"/6974/zak2/Rec_Center_2nd_R","sizes":[[300,250],[336,280]]},{"slotID":"div-gpt-ad-Rec_3rd","slotName":"/6974/zak2/Rec_3rd","sizes":[[300,250],[336,280],[160,600],[300,600]]}].filter(function(slot) {
                    return _isMobile ? slot.isMobileAd : !slot.isMobileAd;
                  });

                  var auctionManager = new (function() {
                    var state = {
                      slots: [],
                      slotsRefreshed: false,
                      auctions: {
                        a9: { completed: false },
                        prebid: { completed: false }
                      }
                    };
                    this.finishAuction = function(auctioneer) {
                      if (state.slotsRefreshed) return;
                      state.auctions[auctioneer].completed = true;
                      if (!this.existsUnfinishedAuction()) this.refreshSlots();
                    };
                    this.existsUnfinishedAuction = function() {
                      return Object.keys(state.auctions).some(function (auctioneer) {
                        return state.auctions[auctioneer].completed === false;
                      });
                    };
                    this.setSlots = function(slots) { state.slots = slots; };
                    this.refreshSlots = function() {
                      if (!state.slots.length || state.slotsRefreshed) return;
                      state.slotsRefreshed = true;
                      googletag.pubads().refresh(state.slots);
                    };

                    setTimeout((function () {
                      this.refreshSlots();
                    }).bind(this), failSafeTimeout);
                  })();

                  window._fetchHeaderBids = function (headerBiddingSlots) {
                    auctionManager.setSlots(headerBiddingSlots);

                    pbjs.que.push(function() {
                      pbjs.rp.requestBids({
                        callback: function (bids) {
                          auctionManager.finishAuction('prebid');
                        },
                        gptSlotObjects: headerBiddingSlots,
                        sizeMappings: {"div-gpt-ad-Mobile_Rec_1st":[{"minViewPort":[0,0],"sizes":[[300,250]]},{"minViewPort":[336,280],"sizes":[[300,250],[336,280]]}],"div-gpt-ad-Mobile_Rec_2nd":[{"minViewPort":[0,0],"sizes":[[300,250]]},{"minViewPort":[336,280],"sizes":[[300,250],[336,280]]}],"div-gpt-ad-Mobile_Rec_3rd":[{"minViewPort":[0,0],"sizes":[[300,250]]},{"minViewPort":[336,280],"sizes":[[300,250],[336,280]]}],"div-gpt-ad-Mobile_Rec_4th":[{"minViewPort":[0,0],"sizes":[[300,250],[160,600],[300,600]]},{"minViewPort":[336,280],"sizes":[[300,250],[336,280],[160,600],[300,600]]}],"div-gpt-ad-Mobile_Rec_5th":[{"minViewPort":[0,0],"sizes":[[300,250],[160,600],[300,600]]},{"minViewPort":[336,280],"sizes":[[300,250],[336,280],[160,600],[300,600]]}],"div-gpt-ad-Mobile_Rec_6th":[{"minViewPort":[0,0],"sizes":[[300,250],[160,600],[300,600]]},{"minViewPort":[336,280],"sizes":[[300,250],[336,280],[160,600],[300,600]]}],"div-gpt-ad-Mobile_Rec_7th":[{"minViewPort":[0,0],"sizes":[[300,250],[160,600],[300,600]]},{"minViewPort":[336,280],"sizes":[[300,250],[336,280],[160,600],[300,600]]}],"div-gpt-ad-Mobile_Rec_8th":[{"minViewPort":[0,0],"sizes":[[300,250],[160,600],[300,600]]},{"minViewPort":[336,280],"sizes":[[300,250],[336,280],[160,600],[300,600]]}],"div-gpt-ad-Mobile_Rec_1st_inf":[{"minViewPort":[0,0],"sizes":[[300,250]]},{"minViewPort":[336,280],"sizes":[[300,250],[336,280]]}]}
                      });
                    });

                    googletag.cmd.push(function() {
                      apstag.fetchBids({
                        slots: apsSlots,
                      }, function(bids) {
                        apstag.setDisplayBids();
                        auctionManager.finishAuction('a9');
                      });
                    });
                  };

                  apstag.init({
                    pubID: '3623',
                    adServer: 'googletag',
                    videoAdServer: 'DFP'
                  });
                })();