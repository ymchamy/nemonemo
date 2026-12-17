(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
                new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
                j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
                'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
        })(window,document,'script','dataLayer','GTM-TPQRM4C');

        

        if (window.trafficSrcCookie) {
            var googleDataCookie = trafficSrcCookie.getCookie();
            if (googleDataCookie) {
                window.dataLayer.push({
                    'Source' : googleDataCookie.ga_source,
                    'Medium' : googleDataCookie.ga_medium,
                    'Campaign' : googleDataCookie.ga_campaign,
                    'Content' : googleDataCookie.ga_content,
                    'Keyword' : googleDataCookie.ga_keyword,
                    'LandingPage' : googleDataCookie.ga_landing_page
                });

                if (googleDataCookie.ga_gclid !== '') {
                    window.dataLayer.push({ 'GCLID': googleDataCookie.ga_gclid });
                }
            }
        }

        window.dataLayer.push({
            'event': 'pageview',
            'TrackingVersion': '1'
        });