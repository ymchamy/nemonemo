$(document).ready(function() {
        $('#form_global_search  input').on('keypress', function(e) {
            if(e.which == 13) {
                e.preventDefault();
                $('#form_global_search').submit();
            }
        });
        jQuery("#form_global_search_button").click(function() {
            $('#form_global_search').submit();
		});

		$(document).on('submit', '#form_global_search', function() {
			var search = $('#searchterm').val();
			var city = $('#param_city').val();
			var state = $('#param_state').val();
			var radius = $('#radius').val();

			var to = "\/Alles";
			if (typeof city === 'string' && city.length > 0) to += "-in-" +  encodeURIComponent(city);
			else if (typeof state === 'string' && state.length > 0) to += "-in-" + encodeURIComponent(state);
			if (typeof search === 'string' && search.length >= 2) {
				  to += "/suche/" + encodeURIComponent(search);
				  if (typeof radius !== 'undefined' && radius.length > 0) to += "?radius=" + radius;
			  }
 
			window.location = to;
			return false;
		});

        $('.input-group-addon .icon-cancel2').click(function() {
            $(this).parent().parent().find('input.form-control').val('');
            $(this).parent().parent().find('input[type="hidden"]').val('');
            handleGeoSearch( null );
        });
        $('#search-area #sPlzOrt').click(function() {
            if ($(this).val().length > 0) {
                $(this).parent().parent().find('.input-group-addon .icon-cancel2').click();
            }
        });

        placeLookup('input#city', function() {
            handleGeoSearch( null );
        });

        handleGeoSearch( null );
    });