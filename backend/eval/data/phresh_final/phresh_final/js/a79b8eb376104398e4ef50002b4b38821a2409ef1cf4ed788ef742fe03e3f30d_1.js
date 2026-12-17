var baseWebServiceURL = "https://admin.hri-ras.ie/HRIWS/api/";

        $('input, textarea').placeholder();

        $(document).foundation();

        $(document).ready(function () {
            
            // MOBILE //
            if ($(window).width() < 768) {
                Tipped.create('.tooltip', {
                    zIndex: 100,
                    position: 'bottom',
                    maxWidth: 300,
                    showOn: 'click',
                    hideOn: 'click'
                });
            }
            
            // DESKTOP //
            else {
                Tipped.create('.tooltip', {
                    zIndex: 100,
                    position: 'bottom',
                    maxWidth: 300
                });
            }

            //ios version check

        

                var iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
              
              
          

                if (iOS) {
                    function iOSVersion() {
                        var match = (navigator.appVersion).match(/OS (\d+)_(\d+)_?(\d+)?/),
                              version = [
                                  parseInt(match[1], 10),
                                  parseInt(match[2], 10),
                                  parseInt(match[3] || 0, 10)
                              ];

                        return parseFloat(version.join('.'));
                    } 

                    ver = iOSVersion();
                    //console.log(ver);
                    //console.log(iOS);

                    if (ver === 8.1) {
             
                    var model = kendo.observable({});
                    $.extend(model, {});
                    displayFoundationModal("#iosVersion", model);
                    }                   
                } 
        });