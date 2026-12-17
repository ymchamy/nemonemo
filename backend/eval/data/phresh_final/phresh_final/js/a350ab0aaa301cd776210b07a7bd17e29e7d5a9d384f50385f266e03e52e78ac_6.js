$(function() {
	$('[data-toggle="popover"]').webuiPopover({trigger:'hover',placement:'auto-top',width:'300px',animation: 'pop'});
	
    $('.progress .progress-bar').progressbar({
        transition_delay: 500,
        display_text: 'fill'
    });
  
  	/* Bootstrap Select - http://plugins.upbootstrap.com/bootstrap-select/ */
  	$('.selectpicker').selectpicker({
        dropupAuto: false,
        size: 10,
        width: '100%'
    });
  });