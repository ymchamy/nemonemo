(function(d, s, id) {
  var js, cnjs = d.getElementsByTagName('head')[0];
  if (d.getElementById(id)) return;
  js = d.createElement(s); js.id = id;
  js.src = "//app.carnow.com/dealers/carnow_plugin.js?key=y1IAtLIA2iDyvFJif2Lr5y7fjHGJwBr7mj2rsgJpptnbbqLx";
  cnjs.appendChild(js, cnjs);
  js.onload = function () { CarNowPlugin.init(); }
}(document, 'script', 'com-carnow-plugin'));