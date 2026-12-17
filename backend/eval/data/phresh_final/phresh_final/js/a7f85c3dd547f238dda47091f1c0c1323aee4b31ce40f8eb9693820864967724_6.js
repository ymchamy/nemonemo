var mapOptions = { center: [lat, lng], zoom: 16 }
    var map = new L.map('listing-map', mapOptions);
    var layer = new L.TileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png');
    map.addLayer(layer);
    L.circleMarker([lat, lng], {
      pane: 'markers1',
      "radius": 100,
      "fillColor": "#00d1c1",
      "color": "#007A87",
      "weight": 2,
      "opacity": 4
    }).addTo(map);
    map.scrollWheelZoom.disable();
    map.zoomControl.setPosition('topright');
    map.on('focus', () => { map.scrollWheelZoom.enable(); });
    map.on('blur', () => { map.scrollWheelZoom.disable(); });
    
    $(function() {
      $(document).click(function (){
        if ($('#map-modal').is(':visible')) {
          map.invalidateSize();
        }
      });
    });