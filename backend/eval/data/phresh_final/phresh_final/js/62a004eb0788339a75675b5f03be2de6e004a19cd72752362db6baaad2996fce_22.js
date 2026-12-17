$.when(window.Pages.rwdReady).done(function () {
			var tabbedWidgetID = 'divTabbed05a3c67a-eda7-4da0-b1ec-69900608baf8';
			var mediaQuerySize = 25;
			if (mediaQuerySize > 0) {
				var mediaElementQuery = '#' + tabbedWidgetID + ':media(this-min-width:' + mediaQuerySize + 'em)';
				var $tabbedWidget = $('#' + tabbedWidgetID);
				window.cpMedia.unregister(mediaElementQuery).register(mediaElementQuery, {
					deferSetup: false,
					setup: function () {
						var liveEditEnabled = $.cookie("enableLiveEdit") === "true";
						if (!liveEditEnabled) {
							$tabbedWidget.addClass('narrow').removeClass('wide');
							cpMedia.diag('$(element).addClass("narrow"), mediaQuery: ' + mediaElementQuery);
							$tabbedWidget.find('.tabbedWidget.cpTabs').hide();
							$tabbedWidget.find('.tabbedWidgetNarrow.cpTabs').show();
							$tabbedWidget.data("tabHeightSet", false);
						}
					},
					match: function () {
						$tabbedWidget.addClass('wide').removeClass('narrow');
						cpMedia.diag('$(element).removeClass("narrow"), mediaQuery: ' + mediaElementQuery);
						$tabbedWidget.find('.tabbedWidget.cpTabs').show();
						$tabbedWidget.find('.tabbedWidgetNarrow.cpTabs').hide();

						if($tabbedWidget.data("tabHeightSet") == false)
						{
							$tabbedWidget.data("tabHeightSet", true);

							var tabbedWidgetID = 'divTabbed05a3c67a-eda7-4da0-b1ec-69900608baf8';
							setTabbedWidgetsTabHeight(tabbedWidgetID);
						}
						$('.cpTabPanels').unbind('click');
					},
					unmatch: function () {
						var liveEditEnabled = $.cookie("enableLiveEdit") === "true";
						if (!liveEditEnabled) {
							$tabbedWidget.addClass('narrow').removeClass('wide');
							cpMedia.diag('$(element).addClass("narrow"), mediaQuery: ' + mediaElementQuery);
							$tabbedWidget.find('.tabbedWidget.cpTabs').hide();
							$tabbedWidget.find('.tabbedWidgetNarrow.cpTabs').show();
						}
						$('.cpTabPanels').click(function() {
							this.scrollIntoView();
						});
					}
				});
			}
		});	
		
		//Used for when page is initially loaded
		if($('#divTabbed05a3c67a-eda7-4da0-b1ec-69900608baf8').hasClass('narrow'))
		{
			$('.cpTabPanels').click(function() {
				this.scrollIntoView();
			});
		}
		

		//If responsive not enabled, execute this after a timeout
		if(!isResponsiveEnabled)
		{
			window.setTimeout(function(){
				var tabbedWidgetID = 'divTabbed05a3c67a-eda7-4da0-b1ec-69900608baf8';
				typeof setTabbedWidgetsTabHeight === "function" && setTabbedWidgetsTabHeight(tabbedWidgetID);
			}, 1500);
		}

		function reinitCarousels() {
			if (window.carouselsToInit) {
				for (var i = 0; i < window.carouselsToInit.length; i++) {
					carouselsToInit[i]();
				}
			}
		}
		function sizeTabbedContent(element){
			if(window.Pages){
				if(window.Pages.onResizeHandlers){
					var setTabbedInterval = setInterval(function () {
						window.Pages.onResizeHandlers.forEach(function(car){car();});
					}, 25)


					setTimeout(function () {
						clearInterval(setTabbedInterval);
						if ($.cookie("enableLiveEdit") === "true") {
							setInterval(function () {
								window.Pages.onResizeHandlers.forEach(function(car){car();});
							}, 2000);
						}
					}, 2500);
					element.onclick="window.setTimeout(function(){reinitCarousels();},2);"
				}
			}
		}

		function adjustTab(e) {
			e.preventDefault();
			window.setTimeout(function(){
				reinitCarousels();
			}, 2);
			sizeTabbedContent(this);
		}

		var tabButtons = document.querySelectorAll("#divTabbed05a3c67a-eda7-4da0-b1ec-69900608baf8 .tabButton");

		tabButtons.forEach(function (tabButton) {
			tabButton.addEventListener("click", adjustTab);
		});