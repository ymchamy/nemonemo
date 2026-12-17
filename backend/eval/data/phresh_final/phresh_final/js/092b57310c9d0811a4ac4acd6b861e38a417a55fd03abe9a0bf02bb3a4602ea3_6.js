tippy('[data-tippy-cddbea35-f256-4c3e-86f9-bdbab84e3513]', {
    boundary: 'window',
    content: function(reference) {
      var id = reference.getAttribute('data-template');
      return $('#' + id).html();
    },
    interactive: true,
    delay: 100,
    onHide: function onHide(i) {
      if ($('.tippy-active[data-tippy-cddbea35-f256-4c3e-86f9-bdbab84e3513]:hover').length) {
        return false;
      };
    }
  })