function getBrowserData(nav) {
            var data = {};

            var ua = data.uaString = nav.userAgent;
            var browserMatch = ua.match(/(edge|opera|chrome|safari|firefox|msie|trident(?=\/))\/?\s*([\d\.]+)/i) || [];
            if (browserMatch[1]) { browserMatch[1] = browserMatch[1].toLowerCase(); }
            var operaMatch = browserMatch[1] === 'chrome';
            if (operaMatch) { operaMatch = ua.match(/\bOPR\/([\d\.]+)/); }

            if (/trident/i.test(browserMatch[1])) {
                var msieMatch = /\brv[ :]+([\d\.]+)/g.exec(ua) || [];
                data.name = 'msie';
                data.version = msieMatch[1];
            }
            else if (operaMatch) {
                data.name = 'opera';
                data.version = operaMatch[1];
            }
            else if (browserMatch[1] === 'safari') {
                if (ua.match(/CriOS\/([\d\.]+)/i) != null)
                    var safariVersionMatch = ua.match(/CriOS\/([\d\.]+)/i);
                else if (ua.match(/version\/([\d\.]+)/i) != null)
                    var safariVersionMatch = ua.match(/version\/([\d\.]+)/i);
                else if (ua.match(/FxiOS\/([\d\.]+)/i) != null)
                    var safariVersionMatch = ua.match(/FxiOS\/([\d\.]+)/i);

                data.name = 'safari';
                data.version = safariVersionMatch[1];
            }
            else if (browserMatch[1] === 'edge') {
                var edgeVersionMatch = ua.match(/version\/([\d\.]+)/i);
                data.name = 'edge';
                data.version = edgeVersionMatch[1];
            }
            else {
                data.name = browserMatch[1];
                data.version = browserMatch[2];
            }

            var versionParts = [];
            if (data.version) {
                var versionPartsMatch = data.version.match(/(\d+)/g) || [];
                for (var i = 0; i < versionPartsMatch.length; i++) {
                    versionParts.push(versionPartsMatch[i]);
                }
                if (versionParts.length > 0) { data.majorVersion = versionParts[0]; }
            }
            data.name = data.name || '(unknown browser name)';
            data.version = {
                full: data.version || '(unknown full browser version)',
                parts: versionParts,
                major: versionParts.length > 0 ? versionParts[0] : '(unknown major browser version)'
            };

            return data;
        };

        var brData = getBrowserData(window.navigator || navigator);
        var browserVersions = (function () {
            var json = null;
            $.ajax({
                'async': false,
                'global': false,
                'url': "config.json",
                'dataType': "json",
                'success': function (data) {
                    browserVersions = data;
                }
            });
            return browserVersions;
        })()

        if (brData.name == 'firefox' && parseInt(brData.version.major) < parseInt(browserVersions[0].version)) {

            $('#browserUpdate').append(' <p id="h1">You are using an <strong>outdated</strong> browser. Please upgrade your browser.</p>');
            document.write('<meta http-equiv="REFRESH" content="0; url=upgrade.html">');
        }
        if (brData.name == 'chrome' && parseInt(brData.version.major) < parseInt(browserVersions[1].version)) {

            $('#browserUpdate').append(' <p id="h1">You are using an <strong>outdated</strong> browser. Please upgrade your browser.</p>');
            document.write('<meta http-equiv="REFRESH" content="0; url=upgrade.html">');
        }
        if (brData.name == 'safari' && parseInt(brData.version.major) < parseInt(browserVersions[2].version)) {

            $('#browserUpdate').append(' <p id="h1">You are using an <strong>outdated</strong> browser. Please upgrade your browser.</p>');
            document.write('<meta http-equiv="REFRESH" content="0; url=upgrade.html">');
        }
        if (brData.name == 'edge' && parseInt(brData.version.major) < parseInt(browserVersions[5].version)) {
            $('#browserUpdate').append(' <p id="h1">You are using an <strong>outdated</strong> browser. Please upgrade your browser.</p>');
            document.write('<meta http-equiv="REFRESH" content="0; url=upgrade.html">');
        }


        if (brData.name == 'msie' && parseInt(brData.version.major) < parseInt(browserVersions[3].version)) {

            $('#browserUpdate').append(' <p id="h1">You are using an <strong>outdated</strong> browser. Please upgrade your browser.</p>');
            document.write('<meta http-equiv="REFRESH" content="0; url=upgrade.html">');
        }
        function iOSversion() {
            if (/iP(hone|od|ad)/.test(navigator.platform)) {

                var v = (navigator.appVersion).match(/OS (\d+)_(\d+)_?(\d+)?/);
                return [parseInt(v[1], 10), parseInt(v[2], 10), parseInt(v[3] || 0, 10)];
            }
        }

        var ver = iOSversion();
        if (ver) {
            if (ver[0] < browserVersions[4].version) {
                $('#browserUpdate').append(' <p id="h1">You are using an <strong>outdated</strong> browser. Please upgrade your browser.</p>');
                document.write('<meta http-equiv="REFRESH" content="0; url=upgrade.html">');
            }
        }

		//ECSI Live Chat Channel             */
			(function (i, s, o, r, g, v, a, m) {
			g = v ? g + '?v=' + v : g; i['BrandEmbassy'] = r;
			i[r] = i[r] || function () { (i[r].q = i[r].q || []).push(arguments) }; i[r].l = +new Date();
			a = s.createElement(o); m = s.getElementsByTagName(o)[0]; a.async = 1;
			a.src = g + '?' + Math.round(Date.now() / 1000 / 3600); m.parentNode.insertBefore(a, m)
			}) (window, document, 'script', 'brandembassy', 'https://livechat-static-de-na1.niceincontact.com/4/chat.js');

			brandembassy('init', 2612, 'chat_993e645b-822c-4050-84e0-b8d5bc3b4771');			

		//SHOW SEND BUTTON*/
			brandembassy('showSendButton');

		//END CHAT button color*/
			brandembassy('setCustomCss', '[data-selector="SECONDARY_BUTTON"] div{color: white !important; background: #104685 !important}');

		//Customizes the width and height of the chat window*/
			let h = window.innerHeight;
			let w = window.innerWidth;
			let doc = document;
			if (w < 525) {
				brandembassy('setWindowWidth', '85');
				brandembassy('setWindowHeight', '90%');
			} else {
				brandembassy('setWindowHeight', '75%');
			}

			screen.orientation.addEventListener("change", function(e) {
				if (window.orientation == 90) {
					document.querySelector('#be-frame').classList.remove('be-frame-mobile');
						}
			});

			brandembassy('setTranslation', 'noAgentOnlineForQueue', ' ');
			brandembassy('setTranslation', 'waitingDescription', 'One moment please…');
			brandembassy('setTranslation', 'allAgentsForQueueAreBusy', 'Thank you for your patience.  We will be with you as soon as possible.');