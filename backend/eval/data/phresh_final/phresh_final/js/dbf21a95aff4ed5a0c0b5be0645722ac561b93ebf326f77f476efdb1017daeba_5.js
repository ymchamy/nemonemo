var searchBoxShow = '0';

		document.addEventListener("DOMContentLoaded", function () {
			var hsrchboxLine = document.getElementById("hsrchbox-line");

			setAccountMenu();
			setIconColor();

			hsrchboxLine.onclick = hsrchboxVsby;
		}, false);

		function hsrchboxVsby() {
			var el = document.getElementById("htxtSearchKeywords");
			var end = el.value.length;
			var isMobile = window.matchMedia("only screen and (max-width: 991px)").matches;
			if (isMobile) {
				// az-header-ads-container height + 5 margin top
				var paddingTop = document.getElementById("headPlacement").offsetHeight + 5;
				var docViewTop = (window.pageYOffset | document.body.scrollTop);
				var windowHeight = window.innerHeight||document.documentElement.clientHeight||document.getElementsByTagName("body")[0].clientHeight;
				var docViewBottom = docViewTop + windowHeight;
				var elemTop = findTopPos(el);
				var elemBottom = elemTop + el.getBoundingClientRect().height;
				
				/* Logic if it is in the viewport */
				if(!((elemBottom <= docViewBottom) && (elemTop >= docViewTop))) {
					window.scroll({
						behavior: "smooth",
						left: 0,
						top: 0 + paddingTop,
					});
	
					if (document.getElementById("hrchboxCollapse").classList.contains("show")) {
						var scrollTimeout;
						addEventListener("scroll", function(e) {
							clearTimeout(scrollTimeout);
							scrollTimeout = setTimeout(function() {
								el.setSelectionRange(end, end);
								el.focus();
							}, 500);
						}, { once: true });	
					} else {
						/* Only toggle the collapse when it is off */
						if (!headerSearchCollapse._element.classList.contains("show")) {
							headerSearchCollapse.toggle();
						}

						var scrollTimeout;
						addEventListener("scroll", function(e) {
							clearTimeout(scrollTimeout);
							scrollTimeout = setTimeout(function() {
								el.setSelectionRange(end, end);
								el.focus();
							}, 500);
						}, { once: true });
					}
				} else {
					headerSearchCollapse.toggle();
					headerSearchCollapseEl.addEventListener("shown.bs.collapse", function() {
						el.setSelectionRange(end, end);
						el.focus();	
					});
				}
			}

			function findTopPos(el) {
				var curtop = 0;
				if (el.offsetParent) {
					do {
						curtop += el.offsetTop;
					} while (el = el.offsetParent);
				}
				return curtop;
			}
		}

		function setIconColor() {
			if(logState == "Log Out") {
				document.querySelector("#mlogIn .fa-user").style.color = "#3377bb";
			}
		}

		function setAccountMenu() {
			if(logState == "Log Out") {
				var menuContentElements = document.getElementsByClassName("az-my-account-menu-content")[0].children;
				var replacementTarget = document.getElementById("dropdown-user-menu");
				var replacementItems = "";
				
				// Iterate through menu items
				for (var i = 0; i < menuContentElements.length ; i++) {
					replacementItems += menuContentElements[i].outerHTML;
				}

				// Replace menu items, add style and override class
				replacementTarget.innerHTML = replacementItems;
				replacementTarget.style.setProperty("padding", "0", "important");
				replacementTarget.classList.add("dropdown-user-menu__set");
			}
		}
		
		/* Start Swipe code */
		document.querySelector("#top").addEventListener("touchstart", headhandleTouchStart, false);        
		document.querySelector("#top").addEventListener("touchmove", headhandleTouchMove, false);

		var xDown = null;
		var yDown = null;

		function headgetTouches(evt) {
			return evt.touches;  // browser API
		}

		function headhandleTouchStart(evt) {
			const firstTouch = headgetTouches(evt)[0];

			xDown = firstTouch.clientX;
			yDown = firstTouch.clientY;
		}

		function headhandleTouchMove(evt) {
			if ( ! xDown || ! yDown ) {
				return;
			}

			var xUp = evt.touches[0].clientX;
			var yUp = evt.touches[0].clientY;

			var xDiff = xDown - xUp;
			var yDiff = yDown - yUp;

			if ( yDiff < -8 ) {
				hsrchboxVsby();
			}
			/* reset values */
			xDown = null;
			yDown = null;
		};
    /* End Swipe code */

		/* Main menu desktop arrow animation */
		var userMainDropdown = document.querySelector(".dropdown-user-main");
		
		userMainDropdown.addEventListener("show.bs.dropdown", dropdownIconToggle);
		userMainDropdown.addEventListener("hide.bs.dropdown", dropdownIconToggle);

		let dropdownIcon = document.querySelector(".dropdown-user-main-menu__angle-icon");
		function dropdownIconToggle() {
			if (dropdownIcon.className.includes("up")) {
				dropdownIcon.classList.remove("up");
				dropdownIcon.classList.add("under");
			} else {
				dropdownIcon.classList.remove("under");
				dropdownIcon.classList.add("up");
			}
		}