function mainInitTgStickers(options) {
			options = options || {};
			if (!RLottie.isSupported) {
				if (options.unsupportedURL) {
					if (!getCookie('stel_notgs')) {
						setCookie('stel_notgs', 1, 7);
					}
					location = options.unsupportedURL;
				}
				return false;
			}
			document.querySelectorAll('.js-tgsticker_image').forEach(function (imgEl) {
				RLottie.init(imgEl, options);
			});
		}
		function removePreloadInit() {
			if (window.addEventListener) {
				window.addEventListener('load', function () {
					document.body.classList.remove('preload');
				}, false);
			} else {
				setTimeout(function () {
					document.body.classList.remove('preload');
				}, 1000)
			}
		}
		function trackDlClick(element, event) {
			var href = element.getAttribute('href'),
				track = element.getAttribute('data-track') || false;

			if (!track || !window.ga) {
				return;
			}

			var trackData = track.toString().split('/');

			ga('send', 'event', trackData[0], trackData[1], href);

			if ((element.getAttribute('target') || '').toLowerCase() != '_blank') {
				setTimeout(function () {
					location.href = href;
				}, 200);
				return false;
			}
		} function mainInitRetinaVideos() {
			var videoEls = document.querySelectorAll('video.video__init_retina');
			var isRetina = window.devicePixelRatio >= 1.5;
			var videoEl, i, badChildren, j, badChild, sources, sourceEl;
			for (i = 0; i < videoEls.length; i++) {
				videoEl = videoEls[i];
				sources = (videoEl.getAttribute('data-sources') || '').split(',');
				sourceEl = document.createElement('source');
				sourceEl.type = 'video/mp4';
				sourceEl.src = sources[isRetina ? 1 : 0];
				videoEl.appendChild(sourceEl);
				videoEl.classList.remove('video__init_retina');
				videoEl.setAttribute('preload', 'auto');
			}
		}

		function mainInitDemoAutoplay(videoLinkElsSelector) {
			var videoLinkEls = document.querySelectorAll(videoLinkElsSelector);
			var videoLinkEl, videoEl, i;
			for (i = 0; i < videoLinkEls.length; i++) {
				videoLinkEl = videoLinkEls[i];
				videoEl = videoLinkEl.querySelector('video');
				if (!videoEl) {
					continue;
				}
				if (videoEl.readyState > 1) {
					mainDemoVideoHover(videoLinkEl, 1);
				} else {
					videoEl.load();
					videoEl.addEventListener('loadeddata', (function (el) {
						return function () {
							setTimeout(function () {
								mainDemoVideoHover(el, 1);
							}, 0)
						}
					})(videoLinkEl), false);
				}
			}
		}

		function mainDemoVideoHover(videoLinkEl, isHover) {
			var outTimeout = videoLinkEl.outTimeout;
			var curIsHover = videoLinkEl.isHover || 0;
			if (outTimeout) {
				clearTimeout(outTimeout);
			}
			if (curIsHover == isHover) {
				return false;
			}
			if (!isHover) {
				outTimeout = setTimeout(function () {
					mainDemoVideoDoHover(videoLinkEl, isHover)
				}, 100);
				videoLinkEl.outTimeout = outTimeout;
				return false;
			}
			mainDemoVideoDoHover(videoLinkEl, isHover);
		}

		function mainDemoVideoDoHover(videoLinkEl, isHover) {
			delete videoLinkEl.outTimeout;

			var videoEl = videoLinkEl.querySelector('video');
			if (isHover) {
				if (videoEl.readyState > 1) {
					videoLinkEl.classList.add('video_play');
					videoEl.play();
					videoLinkEl.isHover = 1;
				}
			} else {
				videoLinkEl.isHover = 0;
			}
			if (!videoEl.inited) {
				videoEl.inited = true;
				// videoEl.onended =
				videoEl.addEventListener('ended', function onVideoEnded(e) {
					if (videoLinkEl.isHover) {
						videoEl.currentTime = 0;
						videoEl.play();
					} else {
						videoEl.pause();
						videoEl.currentTime = 0;
						videoLinkEl.classList.remove('video_play')
					}
				}, false);
			}
		}

		mainInitTgStickers({
			"maxDeviceRatio": 2,
			"cachingModulo": 3,
			"unsupportedURL": "\/?notgs=1"
		});
		removePreloadInit();