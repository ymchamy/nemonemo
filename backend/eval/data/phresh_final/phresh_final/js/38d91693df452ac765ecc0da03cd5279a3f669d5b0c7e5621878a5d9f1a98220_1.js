function initialize() {
                                                        var mapOptions = {
                                                                center: new google.maps.LatLng(44.185936,28.647152),
                                                                zoom: 16
                                                        };
                                                        var map = new google.maps.Map(document.getElementById("map-canvas"), mapOptions);
                                                        
                                                        var markerLatLng = new google.maps.LatLng(44.185936,28.647152);
                                                        marker = new google.maps.Marker({       position: markerLatLng,
                                                                                                                                map: map,
                                                                                                                                icon: 'http://www.sammarinamedical.ro/wp-content/themes/sammarina/images/marker.png',
                                                                                                                                title: 'Sammarina Medical'      });
                                                }
                                                google.maps.event.addDomListener(window, 'load', initialize);