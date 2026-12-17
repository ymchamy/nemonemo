window.addEventListener('load', function () {
			$('*[id^="SideItem"]').each(function () {
				var ids = $('[id="' + this.id + '"]');
				if (ids.length > 1)
					$.each(ids, function (index, value) {
						value.id = value.id + '_' + index;
					});
			});

			$('.hasAccordionChildren .openAccordionNav').click(function (e) {
				e.preventDefault();
				showHideAccordionMenuForSecondaryNav($(this));
			});

			$("#secondaryNav .grippy").each(function () {
				menuManager.setupDraggableElement($(this), SIDE_MENU, '#secondaryNav');
			});

			$("#secondaryNav li").each(function () {
				menuManager.setupDroppableAccordionElement($(this), SIDE_MENU);
			});
		});