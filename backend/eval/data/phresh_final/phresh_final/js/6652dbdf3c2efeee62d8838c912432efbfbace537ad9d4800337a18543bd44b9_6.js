window.mfGtmUserActionDetected = true;
        
        window.mfGtmUserCookiesAllowed = true;
        mfLoadGtm();
        

    function getMfGtmCustomerIdentifier() {
        return localStorage.getItem('mf_gtm_customer_identifier') ? localStorage.getItem('mf_gtm_customer_identifier') : null;
    };

    function mfLoadGtm() {
        if (!window.mfGtmUserActionDetected) return false;
        if (!window.mfGtmLoadBeforeCookieAllowed && !window.mfGtmUserCookiesAllowed) return false;

        if (window.mfGTMTriedToLoad) return;
        window.mfGTMTriedToLoad = true;
        
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
                    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
                j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.setAttributeNode(d.createAttribute('data-ot-ignore'));j.async=true;
                j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-WLZG4N6');
        
    };