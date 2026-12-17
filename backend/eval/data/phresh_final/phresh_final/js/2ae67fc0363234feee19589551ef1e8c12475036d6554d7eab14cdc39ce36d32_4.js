(function (w, d, n, o, g) { 
			w.orbObject = w.orbObject || n;
			if (!w[n]) {
				w[n] = function () {
					return (w[n].q = w[n].q || []).push(arguments);
				};
				w[n].q = w[n].q || [];
			}
			var namespace = document.location.hostname.replace("www.", "");
			(s = d.createElement(o)), (m = d.getElementsByTagName(o)[0]);
			s.async = 1;
			s.src = g + "%3A" + namespace;
			m.parentNode.insertBefore(s, m);
		  })
		(window, document, "orb", "script", "//scripts.orb.ee/tms.js?sid=91w0vA4j");