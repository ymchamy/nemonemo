(function() {
    var isMobileAdSlot = true;
    if (window._queueAdFn && (_isMobile ? isMobileAdSlot : !isMobileAdSlot)) {
      _queueAdFn(function() {
        googletag.display('div-gpt-ad-Mobile_Reward_Front');
      });
    }
  })();