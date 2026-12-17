$('.faux-select').hover(function() {
      $('.dropdown-options').addClass('open');
    }, function() {
      $('.dropdown-options').removeClass('open');
    });

    $('.dropdown-options li').click(function() {
      $('.dropdown-options').removeClass('open');
      const url = $(this).attr('data-url');
      const target = $(this).attr('data-target');
      window.open(url, target);
    });