$(document).ready(function() {
    var el = $("#__bui-c22-3");

    $(".price-modal-trigger").mouseover(function(e) {
      var x = e.pageX;
      var y = e.pageY;
      el.css('position', 'absolute');
      el.css('visibility', 'visible');
      el.css("left", x-200);
      el.css("top", y);
    }).mouseout(function() {
      el.css('visibility', 'hidden');
    });
  })