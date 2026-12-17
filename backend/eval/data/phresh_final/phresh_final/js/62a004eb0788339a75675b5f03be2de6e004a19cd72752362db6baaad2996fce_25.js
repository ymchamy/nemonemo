ttd_dom_ready( function() {
                if (typeof TTDUniversalPixelApi === 'function') {
                    var universalPixelApi = new TTDUniversalPixelApi();
                    universalPixelApi.init("qpruck3", ["or5rilg"], "https://insight.adsrvr.org/track/up");
                }
            });