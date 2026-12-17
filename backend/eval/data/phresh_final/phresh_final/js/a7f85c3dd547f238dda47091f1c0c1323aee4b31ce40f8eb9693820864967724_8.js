$(document).keyup(function(e) {
    if (e.key === "Escape") { // escape key maps to keycode `27`
      $(".menuBtn").removeClass("bui-button--active");
      $(".menuBtn").parent().removeClass("bui-dropdown--active");
      $('.modal-div').hide();
      $(".hideFeedback").trigger("click");
      $('#xp__guests__inputs-container').addClass('hide');
    }
  });