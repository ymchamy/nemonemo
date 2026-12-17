tippy('[data-tippy-b2b886ab-7ea9-4679-91b7-5cc3b2ed25a1]', {
    boundary: 'window',
    content: function(reference) {
      var id = reference.getAttribute('data-template');
      return $('#' + id).html();
     },
    interactive: true,
    delay: 100
  })