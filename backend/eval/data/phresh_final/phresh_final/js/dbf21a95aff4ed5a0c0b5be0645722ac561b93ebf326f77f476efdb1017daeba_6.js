/* Tooltips Eye functionality */
	var loginEyeTooltip = new bootstrap.Tooltip(document.querySelector(".login-header__form-password__eye"), {
		delay: { "show": 3000, "hide": 200 }
	});

	function eyeHeaderHandler(event) {
		event.preventDefault();
		
		var toggleHeaderPassword = document.querySelector("#toggleHeaderPassword");
		var linkHeaderPassword = document.querySelector("#linkHeaderPassword");
		var passwordHeader = document.querySelector("#pw");

		passwordHeader.focus();

		if (passwordHeader.type == "text") {
				loginEyeTooltip.hide();
				loginEyeTooltip.setContent({".tooltip-inner": "SHOW"});

				passwordHeader.setAttribute("type", "password");
				toggleHeaderPassword.classList.remove("fa-eye");
				toggleHeaderPassword.classList.add("fa-eye-slash");
		} else if (passwordHeader.type == "password") {
				loginEyeTooltip.hide();
				loginEyeTooltip.setContent({".tooltip-inner": "HIDE"});

				passwordHeader.setAttribute("type", "text");
				toggleHeaderPassword.classList.remove("fa-eye-slash");
				toggleHeaderPassword.classList.add("fa-eye");
		}		
		return false;
	}