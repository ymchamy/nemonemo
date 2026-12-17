var map, geocoder;
        var markers = [];
        var locations = [];
        var center = {'lat' : 0, 'lng' : 0};
        var zoom = 8;
        var stylers = [
            {
                "elementType": "geometry",
                "stylers": [
                {
                    "color": "#f5f5f5"
                }
                ]
            },
            {
                "elementType": "labels.icon",
                "stylers": [
                {
                    "visibility": "off"
                }
                ]
            },
            {
                "elementType": "labels.text.fill",
                "stylers": [
                {
                    "color": "#616161"
                }
                ]
            },
            {
                "elementType": "labels.text.stroke",
                "stylers": [
                {
                    "color": "#f5f5f5"
                }
                ]
            },
            {
                "featureType": "administrative.land_parcel",
                "elementType": "labels.text.fill",
                "stylers": [
                {
                    "color": "#bdbdbd"
                }
                ]
            },
            {
                "featureType": "landscape",
                "elementType": "geometry",
                "stylers": [
                {
                    "color": "#ffffff"
                }
                ]
            },
            {
                "featureType": "landscape",
                "elementType": "geometry.fill",
                "stylers": [
                {
                    "color": "#ffffff"
                }
                ]
            },
            {
                "featureType": "poi",
                "elementType": "geometry",
                "stylers": [
                {
                    "color": "#ffffff"
                }
                ]
            },
            {
                "featureType": "poi",
                "elementType": "labels.text.fill",
                "stylers": [
                {
                    "color": "#757575"
                }
                ]
            },
            {
                "featureType": "poi.park",
                "elementType": "labels.text.fill",
                "stylers": [
                {
                    "color": "#9e9e9e"
                }
                ]
            },
            {
                "featureType": "road",
                "elementType": "geometry",
                "stylers": [
                {
                    "color": "#eff1f5"
                }
                ]
            },
            {
                "featureType": "road.arterial",
                "elementType": "labels.text.fill",
                "stylers": [
                {
                    "color": "#757575"
                }
                ]
            },
            {
                "featureType": "road.highway",
                "elementType": "geometry",
                "stylers": [
                {
                    "color": "#dedee2"
                }
                ]
            },
            {
                "featureType": "road.highway",
                "elementType": "labels.text.fill",
                "stylers": [
                {
                    "color": "#616161"
                }
                ]
            },
            {
                "featureType": "road.local",
                "elementType": "labels.text.fill",
                "stylers": [
                {
                    "color": "#9e9e9e"
                }
                ]
            },
            {
                "featureType": "transit.line",
                "elementType": "geometry",
                "stylers": [
                {
                    "color": "#e5e5e5"
                }
                ]
            },
            {
                "featureType": "transit.station",
                "elementType": "geometry",
                "stylers": [
                {
                    "color": "#eeeeee"
                }
                ]
            },
            {
                "featureType": "water",
                "elementType": "geometry",
                "stylers": [
                {
                    "color": "#eff1f5"
                }
                ]
            },
            {
                "featureType": "water",
                "elementType": "labels.text.fill",
                "stylers": [
                {
                    "color": "#9e9e9e"
                }
                ]
            }
        ];

        function createMarker(location) {
            return new google.maps.Marker({
                position: location,
                icon: 'https://www.highgrovebathrooms.com.au/media/mageworx/marker_icon/default/Location_pin.png',
                map: map
                            });
        }

        function initialize() {
            var restriction;
                        var countries = JSON.parse('\u005B\u0022au\u0022\u005D');
                restriction = {country: countries};
            
            try {
                initAutocomplete(restriction);
            } catch (error) {

            }

            geocoder = new google.maps.Geocoder();

                                                center = new google.maps.LatLng(-27.3841107,153.0125936);
                            
            var mapOptions = {
                center: center,
                zoom: zoom,
                mapTypeId: google.maps.MapTypeId.roadmap,
                disableDefaultUI: true,
                styles: stylers,
                zoomControl: true
            };

            //Create map
            map = new google.maps.Map(document.getElementById("mw-sl-map"), mapOptions);

            require(["jquery"], function ($) {
                markers = [];
                //Add markers on map
                                    locations['1'] = {lat: -37.5723686, lng: 143.8283507};
                    var marker_1 = createMarker(locations['1']);
                    //Add click action for marker
                    marker_1.addListener('click', function () {
                        map.setCenter(locations['1']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('1');
                    });

                    const contentString_1 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Ballarat</div>";
                    const infowindow_1 = new google.maps.InfoWindow({
                        content: contentString_1,
                      });
                    marker_1.addListener("mouseover", () => {
                        infowindow_1.open(map, marker_1);
                      });
                    marker_1.addListener("mouseout", () => {
                        infowindow_1.close();
                      });
                    marker_1.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-ballarat";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_1);
                                    locations['4'] = {lat: -36.7320199, lng: 144.258337};
                    var marker_4 = createMarker(locations['4']);
                    //Add click action for marker
                    marker_4.addListener('click', function () {
                        map.setCenter(locations['4']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('4');
                    });

                    const contentString_4 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Bendigo</div>";
                    const infowindow_4 = new google.maps.InfoWindow({
                        content: contentString_4,
                      });
                    marker_4.addListener("mouseover", () => {
                        infowindow_4.open(map, marker_4);
                      });
                    marker_4.addListener("mouseout", () => {
                        infowindow_4.close();
                      });
                    marker_4.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-bendigo";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_4);
                                    locations['7'] = {lat: -37.929138, lng: 145.031173};
                    var marker_7 = createMarker(locations['7']);
                    //Add click action for marker
                    marker_7.addListener('click', function () {
                        map.setCenter(locations['7']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('7');
                    });

                    const contentString_7 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Bentleigh</div>";
                    const infowindow_7 = new google.maps.InfoWindow({
                        content: contentString_7,
                      });
                    marker_7.addListener("mouseover", () => {
                        infowindow_7.open(map, marker_7);
                      });
                    marker_7.addListener("mouseout", () => {
                        infowindow_7.close();
                      });
                    marker_7.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-bentleigh";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_7);
                                    locations['10'] = {lat: -37.779457, lng: 144.8474884};
                    var marker_10 = createMarker(locations['10']);
                    //Add click action for marker
                    marker_10.addListener('click', function () {
                        map.setCenter(locations['10']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('10');
                    });

                    const contentString_10 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Braybrook</div>";
                    const infowindow_10 = new google.maps.InfoWindow({
                        content: contentString_10,
                      });
                    marker_10.addListener("mouseover", () => {
                        infowindow_10.open(map, marker_10);
                      });
                    marker_10.addListener("mouseout", () => {
                        infowindow_10.close();
                      });
                    marker_10.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-braybrook";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_10);
                                    locations['13'] = {lat: -33.760925, lng: 151.274827};
                    var marker_13 = createMarker(locations['13']);
                    //Add click action for marker
                    marker_13.addListener('click', function () {
                        map.setCenter(locations['13']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('13');
                    });

                    const contentString_13 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Brookvale</div>";
                    const infowindow_13 = new google.maps.InfoWindow({
                        content: contentString_13,
                      });
                    marker_13.addListener("mouseover", () => {
                        infowindow_13.open(map, marker_13);
                      });
                    marker_13.addListener("mouseout", () => {
                        infowindow_13.close();
                      });
                    marker_13.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/new-south-wales/highgrove-bathrooms-brookvale";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_13);
                                    locations['16'] = {lat: -28.0075725, lng: 153.4123571};
                    var marker_16 = createMarker(locations['16']);
                    //Add click action for marker
                    marker_16.addListener('click', function () {
                        map.setCenter(locations['16']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('16');
                    });

                    const contentString_16 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Bundall</div>";
                    const infowindow_16 = new google.maps.InfoWindow({
                        content: contentString_16,
                      });
                    marker_16.addListener("mouseover", () => {
                        infowindow_16.open(map, marker_16);
                      });
                    marker_16.addListener("mouseout", () => {
                        infowindow_16.close();
                      });
                    marker_16.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-bundall";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_16);
                                    locations['22'] = {lat: -16.9306798, lng: 145.7690312};
                    var marker_22 = createMarker(locations['22']);
                    //Add click action for marker
                    marker_22.addListener('click', function () {
                        map.setCenter(locations['22']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('22');
                    });

                    const contentString_22 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Cairns</div>";
                    const infowindow_22 = new google.maps.InfoWindow({
                        content: contentString_22,
                      });
                    marker_22.addListener("mouseover", () => {
                        infowindow_22.open(map, marker_22);
                      });
                    marker_22.addListener("mouseout", () => {
                        infowindow_22.close();
                      });
                    marker_22.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-cairns";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_22);
                                    locations['25'] = {lat: -34.049687, lng: 150.824912};
                    var marker_25 = createMarker(locations['25']);
                    //Add click action for marker
                    marker_25.addListener('click', function () {
                        map.setCenter(locations['25']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('25');
                    });

                    const contentString_25 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Campbelltown</div>";
                    const infowindow_25 = new google.maps.InfoWindow({
                        content: contentString_25,
                      });
                    marker_25.addListener("mouseover", () => {
                        infowindow_25.open(map, marker_25);
                      });
                    marker_25.addListener("mouseout", () => {
                        infowindow_25.close();
                      });
                    marker_25.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/new-south-wales/highgrove-bathrooms-campbelltown";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_25);
                                    locations['28'] = {lat: -35.3262229, lng: 149.1734808};
                    var marker_28 = createMarker(locations['28']);
                    //Add click action for marker
                    marker_28.addListener('click', function () {
                        map.setCenter(locations['28']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('28');
                    });

                    const contentString_28 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Canberra</div>";
                    const infowindow_28 = new google.maps.InfoWindow({
                        content: contentString_28,
                      });
                    marker_28.addListener("mouseover", () => {
                        infowindow_28.open(map, marker_28);
                      });
                    marker_28.addListener("mouseout", () => {
                        infowindow_28.close();
                      });
                    marker_28.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/australian-capital-territory/highgrove-bathrooms-canberra";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_28);
                                    locations['31'] = {lat: -27.530953, lng: 153.197997};
                    var marker_31 = createMarker(locations['31']);
                    //Add click action for marker
                    marker_31.addListener('click', function () {
                        map.setCenter(locations['31']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('31');
                    });

                    const contentString_31 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Capalaba</div>";
                    const infowindow_31 = new google.maps.InfoWindow({
                        content: contentString_31,
                      });
                    marker_31.addListener("mouseover", () => {
                        infowindow_31.open(map, marker_31);
                      });
                    marker_31.addListener("mouseout", () => {
                        infowindow_31.close();
                      });
                    marker_31.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-capalaba";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_31);
                                    locations['34'] = {lat: -30.316198, lng: 153.087059};
                    var marker_34 = createMarker(locations['34']);
                    //Add click action for marker
                    marker_34.addListener('click', function () {
                        map.setCenter(locations['34']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('34');
                    });

                    const contentString_34 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Coffs\u0020Harbour</div>";
                    const infowindow_34 = new google.maps.InfoWindow({
                        content: contentString_34,
                      });
                    marker_34.addListener("mouseover", () => {
                        infowindow_34.open(map, marker_34);
                      });
                    marker_34.addListener("mouseout", () => {
                        infowindow_34.close();
                      });
                    marker_34.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/new-south-wales/highgrove-bathrooms-coffs-harbour";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_34);
                                    locations['37'] = {lat: -37.9720272, lng: 145.2006597};
                    var marker_37 = createMarker(locations['37']);
                    //Add click action for marker
                    marker_37.addListener('click', function () {
                        map.setCenter(locations['37']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('37');
                    });

                    const contentString_37 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Dandenong</div>";
                    const infowindow_37 = new google.maps.InfoWindow({
                        content: contentString_37,
                      });
                    marker_37.addListener("mouseover", () => {
                        infowindow_37.open(map, marker_37);
                      });
                    marker_37.addListener("mouseout", () => {
                        infowindow_37.close();
                      });
                    marker_37.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-dandenong";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_37);
                                    locations['40'] = {lat: -27.4876694, lng: 153.0412413};
                    var marker_40 = createMarker(locations['40']);
                    //Add click action for marker
                    marker_40.addListener('click', function () {
                        map.setCenter(locations['40']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('40');
                    });

                    const contentString_40 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020East\u0020Brisbane</div>";
                    const infowindow_40 = new google.maps.InfoWindow({
                        content: contentString_40,
                      });
                    marker_40.addListener("mouseover", () => {
                        infowindow_40.open(map, marker_40);
                      });
                    marker_40.addListener("mouseout", () => {
                        infowindow_40.close();
                      });
                    marker_40.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-east-brisbane";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_40);
                                    locations['43'] = {lat: -37.698312, lng: 144.958956};
                    var marker_43 = createMarker(locations['43']);
                    //Add click action for marker
                    marker_43.addListener('click', function () {
                        map.setCenter(locations['43']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('43');
                    });

                    const contentString_43 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Fawkner</div>";
                    const infowindow_43 = new google.maps.InfoWindow({
                        content: contentString_43,
                      });
                    marker_43.addListener("mouseover", () => {
                        infowindow_43.open(map, marker_43);
                      });
                    marker_43.addListener("mouseout", () => {
                        infowindow_43.close();
                      });
                    marker_43.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-fawkner";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_43);
                                    locations['46'] = {lat: -27.4553897, lng: 153.0400661};
                    var marker_46 = createMarker(locations['46']);
                    //Add click action for marker
                    marker_46.addListener('click', function () {
                        map.setCenter(locations['46']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('46');
                    });

                    const contentString_46 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Fortitude\u0020Valley</div>";
                    const infowindow_46 = new google.maps.InfoWindow({
                        content: contentString_46,
                      });
                    marker_46.addListener("mouseover", () => {
                        infowindow_46.open(map, marker_46);
                      });
                    marker_46.addListener("mouseout", () => {
                        infowindow_46.close();
                      });
                    marker_46.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-fortitude-valley";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_46);
                                    locations['49'] = {lat: -38.142011, lng: 144.353061};
                    var marker_49 = createMarker(locations['49']);
                    //Add click action for marker
                    marker_49.addListener('click', function () {
                        map.setCenter(locations['49']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('49');
                    });

                    const contentString_49 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Geelong</div>";
                    const infowindow_49 = new google.maps.InfoWindow({
                        content: contentString_49,
                      });
                    marker_49.addListener("mouseover", () => {
                        infowindow_49.open(map, marker_49);
                      });
                    marker_49.addListener("mouseout", () => {
                        infowindow_49.close();
                      });
                    marker_49.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-geelong";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_49);
                                    locations['52'] = {lat: -32.793188, lng: 151.724859};
                    var marker_52 = createMarker(locations['52']);
                    //Add click action for marker
                    marker_52.addListener('click', function () {
                        map.setCenter(locations['52']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('52');
                    });

                    const contentString_52 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Heatherbrae</div>";
                    const infowindow_52 = new google.maps.InfoWindow({
                        content: contentString_52,
                      });
                    marker_52.addListener("mouseover", () => {
                        infowindow_52.open(map, marker_52);
                      });
                    marker_52.addListener("mouseout", () => {
                        infowindow_52.close();
                      });
                    marker_52.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/new-south-wales/highgrove-bathrooms-heatherbrae";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_52);
                                    locations['55'] = {lat: -25.2861235, lng: 152.8257181};
                    var marker_55 = createMarker(locations['55']);
                    //Add click action for marker
                    marker_55.addListener('click', function () {
                        map.setCenter(locations['55']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('55');
                    });

                    const contentString_55 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Hervey\u0020Bay</div>";
                    const infowindow_55 = new google.maps.InfoWindow({
                        content: contentString_55,
                      });
                    marker_55.addListener("mouseover", () => {
                        infowindow_55.open(map, marker_55);
                      });
                    marker_55.addListener("mouseout", () => {
                        infowindow_55.close();
                      });
                    marker_55.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-hervey-bay";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_55);
                                    locations['58'] = {lat: -42.8332491, lng: 147.2786948};
                    var marker_58 = createMarker(locations['58']);
                    //Add click action for marker
                    marker_58.addListener('click', function () {
                        map.setCenter(locations['58']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('58');
                    });

                    const contentString_58 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Hobart</div>";
                    const infowindow_58 = new google.maps.InfoWindow({
                        content: contentString_58,
                      });
                    marker_58.addListener("mouseover", () => {
                        infowindow_58.open(map, marker_58);
                      });
                    marker_58.addListener("mouseout", () => {
                        infowindow_58.close();
                      });
                    marker_58.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/tasmania/highgrove-bathrooms-hobart";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_58);
                                    locations['61'] = {lat: -37.8737754, lng: 144.7192015};
                    var marker_61 = createMarker(locations['61']);
                    //Add click action for marker
                    marker_61.addListener('click', function () {
                        map.setCenter(locations['61']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('61');
                    });

                    const contentString_61 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Hoppers\u0020Crossing</div>";
                    const infowindow_61 = new google.maps.InfoWindow({
                        content: contentString_61,
                      });
                    marker_61.addListener("mouseover", () => {
                        infowindow_61.open(map, marker_61);
                      });
                    marker_61.addListener("mouseout", () => {
                        infowindow_61.close();
                      });
                    marker_61.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-hoppers-crossing";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_61);
                                    locations['64'] = {lat: -27.607951, lng: 152.761693};
                    var marker_64 = createMarker(locations['64']);
                    //Add click action for marker
                    marker_64.addListener('click', function () {
                        map.setCenter(locations['64']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('64');
                    });

                    const contentString_64 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Ipswich</div>";
                    const infowindow_64 = new google.maps.InfoWindow({
                        content: contentString_64,
                      });
                    marker_64.addListener("mouseover", () => {
                        infowindow_64.open(map, marker_64);
                      });
                    marker_64.addListener("mouseout", () => {
                        infowindow_64.close();
                      });
                    marker_64.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-ipswich";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_64);
                                    locations['67'] = {lat: -26.699588, lng: 153.119539};
                    var marker_67 = createMarker(locations['67']);
                    //Add click action for marker
                    marker_67.addListener('click', function () {
                        map.setCenter(locations['67']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('67');
                    });

                    const contentString_67 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Kawana\u0020Waters</div>";
                    const infowindow_67 = new google.maps.InfoWindow({
                        content: contentString_67,
                      });
                    marker_67.addListener("mouseover", () => {
                        infowindow_67.open(map, marker_67);
                      });
                    marker_67.addListener("mouseout", () => {
                        infowindow_67.close();
                      });
                    marker_67.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-kawana-waters";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_67);
                                    locations['70'] = {lat: -27.931386, lng: 153.376357};
                    var marker_70 = createMarker(locations['70']);
                    //Add click action for marker
                    marker_70.addListener('click', function () {
                        map.setCenter(locations['70']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('70');
                    });

                    const contentString_70 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Labrador</div>";
                    const infowindow_70 = new google.maps.InfoWindow({
                        content: contentString_70,
                      });
                    marker_70.addListener("mouseover", () => {
                        infowindow_70.open(map, marker_70);
                      });
                    marker_70.addListener("mouseout", () => {
                        infowindow_70.close();
                      });
                    marker_70.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-labrador";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_70);
                                    locations['73'] = {lat: -27.292276, lng: 152.984732};
                    var marker_73 = createMarker(locations['73']);
                    //Add click action for marker
                    marker_73.addListener('click', function () {
                        map.setCenter(locations['73']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('73');
                    });

                    const contentString_73 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Lawnton</div>";
                    const infowindow_73 = new google.maps.InfoWindow({
                        content: contentString_73,
                      });
                    marker_73.addListener("mouseover", () => {
                        infowindow_73.open(map, marker_73);
                      });
                    marker_73.addListener("mouseout", () => {
                        infowindow_73.close();
                      });
                    marker_73.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-lawnton";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_73);
                                    locations['76'] = {lat: -32.515303, lng: 115.747401};
                    var marker_76 = createMarker(locations['76']);
                    //Add click action for marker
                    marker_76.addListener('click', function () {
                        map.setCenter(locations['76']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('76');
                    });

                    const contentString_76 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Mandurah</div>";
                    const infowindow_76 = new google.maps.InfoWindow({
                        content: contentString_76,
                      });
                    marker_76.addListener("mouseover", () => {
                        infowindow_76.open(map, marker_76);
                      });
                    marker_76.addListener("mouseout", () => {
                        infowindow_76.close();
                      });
                    marker_76.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/western-australia/highgrove-bathrooms-mandurah";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_76);
                                    locations['79'] = {lat: -34.932172, lng: 138.572829};
                    var marker_79 = createMarker(locations['79']);
                    //Add click action for marker
                    marker_79.addListener('click', function () {
                        map.setCenter(locations['79']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('79');
                    });

                    const contentString_79 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Mile\u0020End</div>";
                    const infowindow_79 = new google.maps.InfoWindow({
                        content: contentString_79,
                      });
                    marker_79.addListener("mouseover", () => {
                        infowindow_79.open(map, marker_79);
                      });
                    marker_79.addListener("mouseout", () => {
                        infowindow_79.close();
                      });
                    marker_79.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/south-australia/highgrove-bathrooms-mile-end";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_79);
                                    locations['82'] = {lat: -32.9883532, lng: 151.6916688};
                    var marker_82 = createMarker(locations['82']);
                    //Add click action for marker
                    marker_82.addListener('click', function () {
                        map.setCenter(locations['82']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('82');
                    });

                    const contentString_82 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Newcastle</div>";
                    const infowindow_82 = new google.maps.InfoWindow({
                        content: contentString_82,
                      });
                    marker_82.addListener("mouseover", () => {
                        infowindow_82.open(map, marker_82);
                      });
                    marker_82.addListener("mouseout", () => {
                        infowindow_82.close();
                      });
                    marker_82.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/new-south-wales/highgrove-bathrooms-newcastle";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_82);
                                    locations['85'] = {lat: -26.408217591849, lng: 153.04744837116};
                    var marker_85 = createMarker(locations['85']);
                    //Add click action for marker
                    marker_85.addListener('click', function () {
                        map.setCenter(locations['85']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('85');
                    });

                    const contentString_85 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Noosa</div>";
                    const infowindow_85 = new google.maps.InfoWindow({
                        content: contentString_85,
                      });
                    marker_85.addListener("mouseover", () => {
                        infowindow_85.open(map, marker_85);
                      });
                    marker_85.addListener("mouseout", () => {
                        infowindow_85.close();
                      });
                    marker_85.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-noosa";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_85);
                                    locations['88'] = {lat: -37.8190688, lng: 145.1782032};
                    var marker_88 = createMarker(locations['88']);
                    //Add click action for marker
                    marker_88.addListener('click', function () {
                        map.setCenter(locations['88']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('88');
                    });

                    const contentString_88 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Nunawading</div>";
                    const infowindow_88 = new google.maps.InfoWindow({
                        content: contentString_88,
                      });
                    marker_88.addListener("mouseover", () => {
                        infowindow_88.open(map, marker_88);
                      });
                    marker_88.addListener("mouseout", () => {
                        infowindow_88.close();
                      });
                    marker_88.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-nunawading";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_88);
                                    locations['91'] = {lat: -31.907713, lng: 115.813167};
                    var marker_91 = createMarker(locations['91']);
                    //Add click action for marker
                    marker_91.addListener('click', function () {
                        map.setCenter(locations['91']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('91');
                    });

                    const contentString_91 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Osborne\u0020Park</div>";
                    const infowindow_91 = new google.maps.InfoWindow({
                        content: contentString_91,
                      });
                    marker_91.addListener("mouseover", () => {
                        infowindow_91.open(map, marker_91);
                      });
                    marker_91.addListener("mouseout", () => {
                        infowindow_91.close();
                      });
                    marker_91.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/western-australia/highgrove-bathrooms-osborne-park";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_91);
                                    locations['94'] = {lat: -33.767029, lng: 150.676485};
                    var marker_94 = createMarker(locations['94']);
                    //Add click action for marker
                    marker_94.addListener('click', function () {
                        map.setCenter(locations['94']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('94');
                    });

                    const contentString_94 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Penrith</div>";
                    const infowindow_94 = new google.maps.InfoWindow({
                        content: contentString_94,
                      });
                    marker_94.addListener("mouseover", () => {
                        infowindow_94.open(map, marker_94);
                      });
                    marker_94.addListener("mouseout", () => {
                        infowindow_94.close();
                      });
                    marker_94.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/new-south-wales/highgrove-bathrooms-penrith";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_94);
                                    locations['97'] = {lat: -37.746423, lng: 145.016488};
                    var marker_97 = createMarker(locations['97']);
                    //Add click action for marker
                    marker_97.addListener('click', function () {
                        map.setCenter(locations['97']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('97');
                    });

                    const contentString_97 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Preston</div>";
                    const infowindow_97 = new google.maps.InfoWindow({
                        content: contentString_97,
                      });
                    marker_97.addListener("mouseover", () => {
                        infowindow_97.open(map, marker_97);
                      });
                    marker_97.addListener("mouseout", () => {
                        infowindow_97.close();
                      });
                    marker_97.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-preston";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_97);
                                    locations['100'] = {lat: -38.3797121, lng: 144.8881362};
                    var marker_100 = createMarker(locations['100']);
                    //Add click action for marker
                    marker_100.addListener('click', function () {
                        map.setCenter(locations['100']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('100');
                    });

                    const contentString_100 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Rosebud</div>";
                    const infowindow_100 = new google.maps.InfoWindow({
                        content: contentString_100,
                      });
                    marker_100.addListener("mouseover", () => {
                        infowindow_100.open(map, marker_100);
                      });
                    marker_100.addListener("mouseout", () => {
                        infowindow_100.close();
                      });
                    marker_100.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-rosebud";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_100);
                                    locations['103'] = {lat: -35.179089, lng: 138.493449};
                    var marker_103 = createMarker(locations['103']);
                    //Add click action for marker
                    marker_103.addListener('click', function () {
                        map.setCenter(locations['103']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('103');
                    });

                    const contentString_103 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Seaford</div>";
                    const infowindow_103 = new google.maps.InfoWindow({
                        content: contentString_103,
                      });
                    marker_103.addListener("mouseover", () => {
                        infowindow_103.open(map, marker_103);
                      });
                    marker_103.addListener("mouseout", () => {
                        infowindow_103.close();
                      });
                    marker_103.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/south-australia/highgrove-bathrooms-seaford";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_103);
                                    locations['106'] = {lat: -36.41463, lng: 145.391118};
                    var marker_106 = createMarker(locations['106']);
                    //Add click action for marker
                    marker_106.addListener('click', function () {
                        map.setCenter(locations['106']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('106');
                    });

                    const contentString_106 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Shepparton</div>";
                    const infowindow_106 = new google.maps.InfoWindow({
                        content: contentString_106,
                      });
                    marker_106.addListener("mouseover", () => {
                        infowindow_106.open(map, marker_106);
                      });
                    marker_106.addListener("mouseout", () => {
                        infowindow_106.close();
                      });
                    marker_106.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-shepparton";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_106);
                                    locations['109'] = {lat: -34.831676, lng: 138.705822};
                    var marker_109 = createMarker(locations['109']);
                    //Add click action for marker
                    marker_109.addListener('click', function () {
                        map.setCenter(locations['109']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('109');
                    });

                    const contentString_109 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Windsor\u0020Gardens</div>";
                    const infowindow_109 = new google.maps.InfoWindow({
                        content: contentString_109,
                      });
                    marker_109.addListener("mouseover", () => {
                        infowindow_109.open(map, marker_109);
                      });
                    marker_109.addListener("mouseout", () => {
                        infowindow_109.close();
                      });
                    marker_109.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/south-australia/highgrove-bathrooms-windsor-gardens";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_109);
                                    locations['112'] = {lat: -33.729404, lng: 150.9752339};
                    var marker_112 = createMarker(locations['112']);
                    //Add click action for marker
                    marker_112.addListener('click', function () {
                        map.setCenter(locations['112']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('112');
                    });

                    const contentString_112 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Castle\u0020Hill</div>";
                    const infowindow_112 = new google.maps.InfoWindow({
                        content: contentString_112,
                      });
                    marker_112.addListener("mouseover", () => {
                        infowindow_112.open(map, marker_112);
                      });
                    marker_112.addListener("mouseout", () => {
                        infowindow_112.close();
                      });
                    marker_112.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/new-south-wales/highgrove-bathrooms-castle-hill";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_112);
                                    locations['118'] = {lat: -19.2699537, lng: 146.7841339};
                    var marker_118 = createMarker(locations['118']);
                    //Add click action for marker
                    marker_118.addListener('click', function () {
                        map.setCenter(locations['118']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('118');
                    });

                    const contentString_118 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Townsville</div>";
                    const infowindow_118 = new google.maps.InfoWindow({
                        content: contentString_118,
                      });
                    marker_118.addListener("mouseover", () => {
                        infowindow_118.open(map, marker_118);
                      });
                    marker_118.addListener("mouseout", () => {
                        infowindow_118.close();
                      });
                    marker_118.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-townsville";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_118);
                                    locations['121'] = {lat: -27.6151518, lng: 153.1151773};
                    var marker_121 = createMarker(locations['121']);
                    //Add click action for marker
                    marker_121.addListener('click', function () {
                        map.setCenter(locations['121']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('121');
                    });

                    const contentString_121 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Underwood</div>";
                    const infowindow_121 = new google.maps.InfoWindow({
                        content: contentString_121,
                      });
                    marker_121.addListener("mouseover", () => {
                        infowindow_121.open(map, marker_121);
                      });
                    marker_121.addListener("mouseout", () => {
                        infowindow_121.close();
                      });
                    marker_121.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-underwood";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_121);
                                    locations['124'] = {lat: -38.169197, lng: 145.9309997};
                    var marker_124 = createMarker(locations['124']);
                    //Add click action for marker
                    marker_124.addListener('click', function () {
                        map.setCenter(locations['124']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('124');
                    });

                    const contentString_124 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Warragul</div>";
                    const infowindow_124 = new google.maps.InfoWindow({
                        content: contentString_124,
                      });
                    marker_124.addListener("mouseover", () => {
                        infowindow_124.open(map, marker_124);
                      });
                    marker_124.addListener("mouseout", () => {
                        infowindow_124.close();
                      });
                    marker_124.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-warragul";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_124);
                                    locations['127'] = {lat: -33.415861, lng: 151.330505};
                    var marker_127 = createMarker(locations['127']);
                    //Add click action for marker
                    marker_127.addListener('click', function () {
                        map.setCenter(locations['127']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('127');
                    });

                    const contentString_127 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020West\u0020Gosford</div>";
                    const infowindow_127 = new google.maps.InfoWindow({
                        content: contentString_127,
                      });
                    marker_127.addListener("mouseover", () => {
                        infowindow_127.open(map, marker_127);
                      });
                    marker_127.addListener("mouseout", () => {
                        infowindow_127.close();
                      });
                    marker_127.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/new-south-wales/highgrove-bathrooms-west-gosford";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_127);
                                    locations['130'] = {lat: -36.1136805, lng: 146.8930883};
                    var marker_130 = createMarker(locations['130']);
                    //Add click action for marker
                    marker_130.addListener('click', function () {
                        map.setCenter(locations['130']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('130');
                    });

                    const contentString_130 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Wodonga</div>";
                    const infowindow_130 = new google.maps.InfoWindow({
                        content: contentString_130,
                      });
                    marker_130.addListener("mouseover", () => {
                        infowindow_130.open(map, marker_130);
                      });
                    marker_130.addListener("mouseout", () => {
                        infowindow_130.close();
                      });
                    marker_130.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-wodonga";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_130);
                                    locations['133'] = {lat: -34.4901341, lng: 150.8885598};
                    var marker_133 = createMarker(locations['133']);
                    //Add click action for marker
                    marker_133.addListener('click', function () {
                        map.setCenter(locations['133']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('133');
                    });

                    const contentString_133 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Wollongong</div>";
                    const infowindow_133 = new google.maps.InfoWindow({
                        content: contentString_133,
                      });
                    marker_133.addListener("mouseover", () => {
                        infowindow_133.open(map, marker_133);
                      });
                    marker_133.addListener("mouseout", () => {
                        infowindow_133.close();
                      });
                    marker_133.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/new-south-wales/highgrove-bathrooms-wollongong";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_133);
                                    locations['135'] = {lat: -38.1014977, lng: 147.0685548};
                    var marker_135 = createMarker(locations['135']);
                    //Add click action for marker
                    marker_135.addListener('click', function () {
                        map.setCenter(locations['135']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('135');
                    });

                    const contentString_135 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Sale</div>";
                    const infowindow_135 = new google.maps.InfoWindow({
                        content: contentString_135,
                      });
                    marker_135.addListener("mouseover", () => {
                        infowindow_135.open(map, marker_135);
                      });
                    marker_135.addListener("mouseout", () => {
                        infowindow_135.close();
                      });
                    marker_135.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-sale";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_135);
                                    locations['138'] = {lat: -32.0275102, lng: 115.9461068};
                    var marker_138 = createMarker(locations['138']);
                    //Add click action for marker
                    marker_138.addListener('click', function () {
                        map.setCenter(locations['138']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('138');
                    });

                    const contentString_138 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Cannington</div>";
                    const infowindow_138 = new google.maps.InfoWindow({
                        content: contentString_138,
                      });
                    marker_138.addListener("mouseover", () => {
                        infowindow_138.open(map, marker_138);
                      });
                    marker_138.addListener("mouseout", () => {
                        infowindow_138.close();
                      });
                    marker_138.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/western-australia/highgrove-bathrooms-cannington";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_138);
                                    locations['141'] = {lat: -34.2120075, lng: 142.1416494};
                    var marker_141 = createMarker(locations['141']);
                    //Add click action for marker
                    marker_141.addListener('click', function () {
                        map.setCenter(locations['141']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('141');
                    });

                    const contentString_141 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Mildura</div>";
                    const infowindow_141 = new google.maps.InfoWindow({
                        content: contentString_141,
                      });
                    marker_141.addListener("mouseover", () => {
                        infowindow_141.open(map, marker_141);
                      });
                    marker_141.addListener("mouseout", () => {
                        infowindow_141.close();
                      });
                    marker_141.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/victoria/highgrove-bathrooms-mildura";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_141);
                                    locations['145'] = {lat: -27.5675611, lng: 151.9463256};
                    var marker_145 = createMarker(locations['145']);
                    //Add click action for marker
                    marker_145.addListener('click', function () {
                        map.setCenter(locations['145']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('145');
                    });

                    const contentString_145 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Toowoomba</div>";
                    const infowindow_145 = new google.maps.InfoWindow({
                        content: contentString_145,
                      });
                    marker_145.addListener("mouseover", () => {
                        infowindow_145.open(map, marker_145);
                      });
                    marker_145.addListener("mouseout", () => {
                        infowindow_145.close();
                      });
                    marker_145.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-toowoomba";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_145);
                                    locations['146'] = {lat: -23.3634147, lng: 150.5221329};
                    var marker_146 = createMarker(locations['146']);
                    //Add click action for marker
                    marker_146.addListener('click', function () {
                        map.setCenter(locations['146']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('146');
                    });

                    const contentString_146 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Rockhampton</div>";
                    const infowindow_146 = new google.maps.InfoWindow({
                        content: contentString_146,
                      });
                    marker_146.addListener("mouseover", () => {
                        infowindow_146.open(map, marker_146);
                      });
                    marker_146.addListener("mouseout", () => {
                        infowindow_146.close();
                      });
                    marker_146.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/queensland/highgrove-bathrooms-rockhampton";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_146);
                                    locations['148'] = {lat: -33.4190258, lng: 149.6232963};
                    var marker_148 = createMarker(locations['148']);
                    //Add click action for marker
                    marker_148.addListener('click', function () {
                        map.setCenter(locations['148']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('148');
                    });

                    const contentString_148 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Bathurst</div>";
                    const infowindow_148 = new google.maps.InfoWindow({
                        content: contentString_148,
                      });
                    marker_148.addListener("mouseover", () => {
                        infowindow_148.open(map, marker_148);
                      });
                    marker_148.addListener("mouseout", () => {
                        infowindow_148.close();
                      });
                    marker_148.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/new-south-wales/highgrove-bathrooms-bathurst";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_148);
                                    locations['149'] = {lat: -28.2027403, lng: 153.5386205};
                    var marker_149 = createMarker(locations['149']);
                    //Add click action for marker
                    marker_149.addListener('click', function () {
                        map.setCenter(locations['149']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('149');
                    });

                    const contentString_149 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Tweed\u0020Heads</div>";
                    const infowindow_149 = new google.maps.InfoWindow({
                        content: contentString_149,
                      });
                    marker_149.addListener("mouseover", () => {
                        infowindow_149.open(map, marker_149);
                      });
                    marker_149.addListener("mouseout", () => {
                        infowindow_149.close();
                      });
                    marker_149.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/new-south-wales/highgrove-bathrooms-tweed-heads";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_149);
                                    locations['150'] = {lat: -12.4002278, lng: 130.852925};
                    var marker_150 = createMarker(locations['150']);
                    //Add click action for marker
                    marker_150.addListener('click', function () {
                        map.setCenter(locations['150']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('150');
                    });

                    const contentString_150 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Darwin</div>";
                    const infowindow_150 = new google.maps.InfoWindow({
                        content: contentString_150,
                      });
                    marker_150.addListener("mouseover", () => {
                        infowindow_150.open(map, marker_150);
                      });
                    marker_150.addListener("mouseout", () => {
                        infowindow_150.close();
                      });
                    marker_150.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/northern-territory/highgrove-bathrooms-darwin";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_150);
                                    locations['151'] = {lat: -28.8639179, lng: 153.5376307};
                    var marker_151 = createMarker(locations['151']);
                    //Add click action for marker
                    marker_151.addListener('click', function () {
                        map.setCenter(locations['151']);
                        map.setZoom(zoom + 5);
                        showLocationDetails('151');
                    });

                    const contentString_151 = "<div class='figure-caption'>Highgrove\u0020Bathrooms\u0020\u002D\u0020Ballina</div>";
                    const infowindow_151 = new google.maps.InfoWindow({
                        content: contentString_151,
                      });
                    marker_151.addListener("mouseover", () => {
                        infowindow_151.open(map, marker_151);
                      });
                    marker_151.addListener("mouseout", () => {
                        infowindow_151.close();
                      });
                    marker_151.addListener("click", () => {
                        window.location.href = "https://www.highgrovebathrooms.com.au/stores/new-south-wales/highgrove-bathrooms-ballina";
                        /*$('#mw-sl__lat').val('');
                        $('#mw-sl__lng').val('');//
                        $('.load_store_list').val('1');
                        $('.mw-sl_search_text').val('');


                        $('#mw_administrative_area_level_1').val('');
                        $('#mw_locality').val('');
                        $("#mw-store-locator-locations #locator-filter-list #location-area").text("");
                        searchLocation('by_radius');*/

                        //not required
                        //$('#mw_locality').val('');
                        //var str = '';
                        //var res = str.replace("Highgrove Bathrooms - ", "");
                        //$('#mw_locality').val(res);
                      });




                markers.push(marker_151);
                
                //Group markers in clusters
                //It's possible to change gridSize for better clusters size depending on stores count
                var markerCluster = new MarkerClusterer(map, markers,
                    {
                        imagePath: 'https\u003A\u002F\u002Fwww.highgrovebathrooms.com.au\u002Fstatic\u002Fversion1761814028\u002Ffrontend\u002FOse\u002FResponsive\u002Fen_AU\u002FMageWorx_StoreLocator\u002Fimages\u002Fm',
                        gridSize: 30
                    });

                //Set center on pin when show store details
                $(document).on('set_map_center_on_location', function(event) {
                    var code = event.target.id;
                    if (!code) {
                        code = $(event.target).closest('div').attr('id');
                    }

                    map.setCenter(locations[code]);
                    map.setZoom(zoom + 5);
                });

                //Add action on filter click
                $(document).on('set_map_center_on_filter_item', function(event) {
                    var code = event.target.id;
                    if (code !== 'all_stores') {
                        geocoder.geocode({'address': $(event.target).html()}, function (results, status) {
                            if (status === 'OK') {
                                map.setCenter(results[0].geometry.location);
                                map.setZoom(zoom + 1);
                            } else {
                                console.log('Geocode was not successful for the following reason: ' + status);
                            }
                        });
                    }
                });

                //Set map on default center by click on pin
                $('.pin-to-center').click(function () {
                    map.setCenter(center);
                    map.setZoom(zoom);
                });

                //Set center on pin when show current position and add pin
                $(document).on('show_current_position', function(event, coordinates) {
                    var currentPosition = new google.maps.LatLng(coordinates);
                    map.setCenter(currentPosition);
                });

                function showLocationDetails(code) {
                    if ($('.mw-store-locator-active-place.store-list-item').hasClass('is-active')) {
                        $('.mw-store-locator-active-place.store-list-item').removeClass('is-active');
                    }

                    $('.mw-sl__stores__filters').removeClass('is-active');
                    $('.mw-sl__stores__details').removeClass('is-active');
                    $('.location-header').removeClass('is-active');
                    $('#location-header').toggleClass('is-active');

                    if ($('#location-details_' + code).length < 1) {
                        var currentPage =  $('.current_page_type').attr('id');
                        $.ajax({
                            url: 'https://www.highgrovebathrooms.com.au/store_locator/location/locationdetail?_=' + new Date().getTime() + '&id=' + code
                                + '&current_page=' + currentPage,
                            type: 'POST',
                            isAjax: true,
                            dataType: 'html',
                            showLoader: true,
                            data: mwLocations,
                            success: function (xhr, status, errorThrown) {
                                // if ($('#location_details').length > 0) {
                                //     $(xhr).appendTo('#location_details');
                                // } else {
                                //     $(xhr).appendTo('#location_details_' + code);
                                // }
                                $('.location-info-block_' + code).toggleClass('is-active');
                                $('#location-details_' + code).toggleClass('is-active');
                                $('#location-header').toggleClass('is-active');
                                $('#location-header_' + code).toggleClass('is-active');
                            },
                            error: function (xhr, status, errorThrown) {
                                console.log('There was an error loading stores\' data.');
                                console.log(errorThrown);
                            }
                        });
                    } else {
                        $('.location-info-block_' + code).toggleClass('is-active');
                        $('#location-details_' + code).toggleClass('is-active');
                        $('#location-header').toggleClass('is-active');
                        $('#location-header_' + code).toggleClass('is-active');
                    }
                    $('.location-info-block_' + code).addClass('mw-store-locator-active-place');
                    if ($('.mw-sl__content--map-top').length) {
                        // $('.location-info-block_' + code).insertBefore(jQuery('.mw-sl__stores__list__item').first());
                        $([document.documentElement, document.body]).animate({
                            scrollTop: jQuery(".mw-sl__stores__list").offset().top
                        }, 500);
                    }
                }
                google.maps.event.addListenerOnce(map, 'tilesloaded', function(){
                    var pageIdentifier = jQuery('#locationPopup #page_identifier').val();
                    if(jQuery('#region_page').val())
                        var pageRegion = jQuery('#region_page').val();
                    else
                        var pageRegion = '0';

                    if(pageIdentifier=='mw-store-locator' || pageRegion=='1')
                    {
                        if ($('#load_map_here').length)
                        {
                            $('#load_map_data').html($('#mw-sl-map').html())
                        }
                    }
                });
            });
        }

        require(["jquery"], function ($) {
            $(document).on('map_initialize', function () {
                initialize();
            });

            $( document ).ready(function() {
                if ( $('#locationPopup #mw-store-locator-locations #cms_locations').length) {
                    $('#locationPopup').trigger('map_initialize');
                }
            });
        });