(function() {
    $('.search_txt').on('input', function() {
      if ($(this).val() !== '') {
        $(this).parent('form').attr('has-value', '')
      } else {
        $(this).parent('form').removeAttr('has-value')
      }
    })

    $('oem-drawer').on('click', function(e) {
      e.stopPropagation();
      $(this).find('oem-drawer-popup').removeAttr('hidden')
      $('#card-header').addClass('on')
    })
    $('oem-drawer-popup-mask').on('click', function(e) {
      e.stopPropagation();
      $(this).parent('oem-drawer-popup').attr('hidden', '')
      $('#card-header').removeClass('on')
    })
  })()