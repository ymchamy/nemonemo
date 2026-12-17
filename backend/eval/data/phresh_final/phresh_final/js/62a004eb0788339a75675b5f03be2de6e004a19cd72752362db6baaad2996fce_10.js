(function () {
			function setupMenu() {
				const menuID = 'mainNavMenu';
				const menuType = MAIN_MENU;

				//setup menu manager properties for main menu
				if (!menuManager.mobileMainNav && true)
					menuManager.adjustMainItemsWidth('#' + menuID);
				menuManager.isMainMenuEditable = false;
				menuManager.mainMenuMaxSubMenuLevels = 4;
				menuManager.setMOMMode(2, menuType);

				//Init main menu
				const setupDraggable = menuManager.isMainMenuEditable;
				const urlToGetHiddenMenus = '/Pages/MenuMain/HiddenMainSubMenus?pageID=1&moduleID=&themeID=17&menuContainerID=mainNav';

				menuManager.setupMenu(menuID, 'mainNav', menuType, setupDraggable, urlToGetHiddenMenus);
				menuManager.mainMenuInit = true;
				menuManager.mainMenuTextResizer = false;
				if (1.00 > 0)
					menuManager.mainMenuTextResizerRatio = 1.00;
				if (window.isResponsiveEnabled)
					menuManager.mainMenuReady.resolve();

			}

			if (document.readyState === "complete"
				|| document.readyState === "loaded"
				|| document.readyState === "interactive") {
				setupMenu();
				return;
			}

			document.addEventListener("DOMContentLoaded", setupMenu);
		})();