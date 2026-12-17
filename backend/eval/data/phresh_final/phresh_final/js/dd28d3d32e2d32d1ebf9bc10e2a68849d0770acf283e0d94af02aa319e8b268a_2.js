function populateAntiForgery(token) {
			var input = document.createElement("input");
			input.name = "__RequestVerificationToken";
			input.type = "hidden";
			input.value = token;
			var absPat = /^https?:\/\/|^\/\//i;
			var forms = document.getElementsByTagName("form");
			for (var i = 0; i < forms.length; i++) {
				if (forms[i].method == "post" &&
					!forms[i].querySelector('[name="__RequestVerificationToken"]') &&
					!absPat.test(forms[i].getAttribute("action"))) {
					forms[i].appendChild(input.cloneNode());
				}
			}
		}

		function getAntiForgeryToken(callback, error) {
			var xhr = new XMLHttpRequest();
			xhr.open("GET", "/antiforgery");
			xhr.addEventListener("load", function() {
				try {
					if (this.status !== 200) {
						throw Error("Invalid status. Could not retrieve antiforgery token.");
		}
					var obj = JSON.parse(this.responseText);
					callback(obj.token);
				} catch (e) {
					typeof error === "function" && error(e);
				}
			});
			xhr.send();
		}

		getAntiForgeryToken(function(token) {
			if (document.readyState === "complete"
				|| document.readyState === "loaded" 
				|| document.readyState === "interactive") {
				populateAntiForgery(token);
				return;
			}
			document.addEventListener("DOMContentLoaded", function() {
				populateAntiForgery(token);
			}, false);
		}, console.error);