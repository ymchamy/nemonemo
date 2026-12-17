var gsscript_load = 0;
					function az_enable_gsignup() {
						if (gsscript_load == 0) {
							gsscript_load = 1;
							var az_gsignin = document.querySelector(".az_gsignin");
							var az_gsignin_login = document.querySelector(".az_gsignin_login");
							var az_gsignup_create = document.querySelector(".az_gsignup_create");
							var az_gsignup_create_two = document.querySelector(".az_gsignup_create_two");
							
							if (!!az_gsignin) {
								var parentwidth = az_gsignin.parentElement.offsetWidth;
								az_gsignin.firstElementChild.setAttribute("data-width", percentage(parentwidth, 80));
							}
	
							if (!!az_gsignup_create) {
								var parentwidth = az_gsignup_create.parentElement.offsetWidth;
								az_gsignup_create.firstElementChild.setAttribute("data-width", percentage(parentwidth, 80));
							}
	
							if (!!az_gsignup_create_two) {
								var parentwidth = az_gsignup_create_two.parentElement.offsetWidth;
								az_gsignup_create_two.firstElementChild.setAttribute("data-width", percentage(parentwidth, 80));
							}
							
							if (!!az_gsignin_login) {
								if (window.matchMedia("(min-width: 400px)").matches) {
									az_gsignin_login.firstElementChild.setAttribute("data-width", percentage(318, 80));
								} else {
									az_gsignin_login.firstElementChild.setAttribute("data-width", percentage(280, 80));
								}
							}
	
							function percentage(partialValue, totalValue) {
								return Math.round((partialValue * totalValue) / 100);
							}
							
							enable_gsignup_real();
						}
					}
				
				function enable_gsignup_real() {
					var gsscript = document.createElement("script");
					gsscript.type="text/javascript";
					gsscript.src="https://accounts.google.com/gsi/client";
					gsscript.setAttribute("async", "");
					gsscript.setAttribute("defer", "");
					document.getElementsByTagName("head")[0].appendChild(gsscript);
				}