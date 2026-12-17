/* Set full year func */
  document.querySelector(".copyright-year").innerHTML = new Date().getFullYear();

	var btnSkip       = document.querySelector(".btn-skip");
  var main          = document.getElementById("main");
  var innersContent = document.getElementById("innerContent");
  var click;

	!!main ? mainSkip = main : mainSkip = innersContent;

	document.addEventListener("DOMContentLoaded", function() {
		if (!!btnSkip) btnSkip.style.display = "block";
	});

	if (!!mainSkip && !!btnSkip) {
		btnSkip.addEventListener("click", skipContent.bind(null, mainSkip, btnSkip), false);
		btnSkip.addEventListener("focus", focusSkipContent.bind(null, mainSkip, btnSkip), false);
		btnSkip.addEventListener("focusout", blurSkipContent.bind(null, mainSkip, btnSkip), false);
	
		function skipContent(mainSkip, btnSkip) {
			if (!!mainSkip) {
				click = false;
				btnSkip.classList.add("az-visually-hidden");
				btnSkip.style.left = "-9999px";
				mainSkip.style.outline = "none";
				mainSkip.setAttribute("tabindex", "0");
				mainSkip.focus();
			}
		}
		
		function focusSkipContent(mainSkip, btnSkip) {
			if (!!mainSkip) {
				click = true;
				btnSkip.classList.remove("az-visually-hidden");
				btnSkip.style.left = "15px";
				btnSkip.removeAttribute("tabindex");
			}
		}
	
		function blurSkipContent(mainSkip, btnSkip) {
			if (click && !!mainSkip) {
				btnSkip.classList.add("az-visually-hidden");
				btnSkip.style.left = "-9999px";
				document.getElementById("logo-link").focus();
			}
		}
	}