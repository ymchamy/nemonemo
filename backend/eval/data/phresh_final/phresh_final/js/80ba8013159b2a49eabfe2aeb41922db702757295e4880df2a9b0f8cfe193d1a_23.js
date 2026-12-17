(function() {
    var isMobileAdSlot = false;
    if (window._queueAdFn && (_isMobile ? isMobileAdSlot : !isMobileAdSlot)) {
      _queueAdFn(function() {
        googletag.display('div-gpt-ad-Rec_Center_1st_R');
      });
    }
  })();