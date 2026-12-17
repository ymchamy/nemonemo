$(function() {
      let top = $('#top-bar').length !== 0
        ? $('#top-bar').height() + 20
        : 0
      $('#card-header').css('top', `-${top}px`);
    })