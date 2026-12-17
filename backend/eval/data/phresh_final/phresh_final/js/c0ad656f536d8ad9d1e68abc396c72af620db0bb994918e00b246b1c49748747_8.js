function sr_menus_setupMainNav_button_inline () {
    if (sr_detect_operaMini || !("classList" in document.createElement("_"))) {
	return false;
    }
    var nav_trigger = document.getElementById('nav_trigger');
    if(!nav_trigger || nav_trigger.triggered) {
	return false;
    }
    nav_trigger.triggered = true;
    var nav = document.getElementById('nav');
    var nav_trigger_a = nav_trigger.querySelector('a');
    if (nav_trigger_a) {
	nav_trigger_a.setAttribute('href','javascript:void(0)');
	nav_trigger.onclick = function (event) {
	    nav.classList.toggle('open');
	    var is_open = nav.classList.contains('open');
	    if (is_open) {
		nav_trigger.classList.add('open');
	    }
	    else {
		nav_trigger.classList.remove('open');
	    }
	    event.preventDefault();
	    try { sr_record_analytics_event('MainNavButtonClick_inline',sr_record_directory(),sr_record_page());}
	    catch(err) {}
	};
    }
    return true;
}
sr_menus_setupMainNav_button_inline();