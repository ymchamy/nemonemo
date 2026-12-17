function showVerifyEmailMessage() {
			var params = new URLSearchParams(window.location.search);
			if (params.get('verifyEmail') === 'true') {
				$('.card-message')
						.addClass('info-message')
						.text('Please verify your email using the link sent to it, then try again.');

				params.delete('verifyEmail');
				var newQuery = params.toString();
				var newUrl = window.location.pathname + (newQuery ? '?' + newQuery : '');
				history.replaceState(null, '', newUrl);
			}
		}

		$(document).ready(function() {
            var params = new URLSearchParams(window.location.search);
            var lang = params.get("lang");
            var locale = "en";

            if (lang && lang.toLowerCase() === "fr_ca") {
                locale = "fr";
            }

            if (locale === "fr") {
                window.Parsley.setLocale("fr");
            } else {
                window.Parsley.setLocale("en");
            }

			showVerifyEmailMessage();
		});