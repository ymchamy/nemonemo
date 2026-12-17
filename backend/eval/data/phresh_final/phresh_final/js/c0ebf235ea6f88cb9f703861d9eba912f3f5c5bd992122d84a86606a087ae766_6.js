grecaptcha.ready(function () {
							grecaptcha.execute('6LeBBr8qAAAAAAynLBcSgTpeP_cvRStJdxpApomz', { action: 'contact' }).then(function (token) {
								var recaptchaResponse = document.getElementById('recaptchaResponse');
								recaptchaResponse.value = token;
							});
						});