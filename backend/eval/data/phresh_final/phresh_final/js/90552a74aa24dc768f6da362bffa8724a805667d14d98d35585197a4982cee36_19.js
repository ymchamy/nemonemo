try {
    const [dataMetafields = {}] = [
      {"appStatus":true,"removeBrandingForNewShop":true,"widgetSetting":{"footerTitle":"Powered by Sea","detectLanguage":["browser-language"],"mobileRatio":"full-screen","buttonIcon":"pajamas","buttonSize":"small","textFont":"inherit","defaultLanguage":"en-US","customCSS":"","headerTitle":"","brandBgColor":"#F5F5F5","titleSectionTextColor":"#272D36","titleSectionBgColor":"#FFFFFF","resetButtonTextColor":"#FFFFFF","hideButtonTextColor":"#B50700","shopId":"Y656ZdUtyc2DFLpIKLOl","brandSecondaryColor":"#06038D","createdAt":"2025-06-04T23:10:24.745Z","brandPrimaryColor":"#0000FF","preset":"default","id":"wwtmzqe7o71Xhh5qTFvM","resetButtonBgColor":"#0000FF","position":"right","buttonPosition":"middle"},"menuSetting":{"statementLink":"https://infinity-cable-products.myshopify.com/pages/accessibility-statement","allowResizeContent":true,"allowAccessibilityProfiles":true,"enableShowHideWidget":true,"allowResetAdjustment":true,"enableStatementLink":true,"enableContrast":true,"enableSaturation":true,"enableHighlightLinks":true,"enableTextSize":true,"enableTextAlignment":true,"enableLetterSpacing":true,"enableLineSpacing":true,"enableFont":true,"enableTextMagnifier":true,"enableMuteSound":true,"enableHideImages":true,"enableStopAnimations":true,"enableReaderView":true,"enableReadingGuide":true,"enablePageStructure":true,"enableBWCursor":true,"shopId":"Y656ZdUtyc2DFLpIKLOl","createdAt":"2025-06-04T23:10:24.733Z","allowChangeLanguage":true,"enableTextToSpeech":true,"id":"nyGUbZuyE1OEcTDaR4mr"},"translations":{},"shopId":"Y656ZdUtyc2DFLpIKLOl","lastUpdated":"2025-08-06T17:14:59.094Z"},
    ];
    const isBlock = false;
    const isV2Shop = false;
    const initData = () => ({
      ...dataMetafields,
      isBlock,
      isV2Shop
    });

    if (!window.SEA_ACCESSIBILITY) {
      window.SEA_ACCESSIBILITY = initData();
    }
    window.SEA_ACCESSIBILITY = {...window.SEA_ACCESSIBILITY, ...initData()};
  } catch (e) {
    console.error('Error assigning sea accessibility variable', e);
  }