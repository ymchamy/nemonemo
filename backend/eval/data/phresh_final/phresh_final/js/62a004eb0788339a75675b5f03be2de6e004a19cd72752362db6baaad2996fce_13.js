function SlideshowWidgetCallback(widgetID, response) {
		if (window.ContentCollectionInstance.IsWorkingCopy) {
			//Remove this field since the partial view adds it back.
			$('#slideshow' + widgetID).find('.hdnSlideshowUniqueID').remove();
			if ($('#slideshow' + widgetID).find('.cpSlideshow').length > 0)
				$('#slideshow' + widgetID).find('.cpSlideshow').replaceWith(response);
			else
				$('#slideshow' + widgetID).find('.slideshowOptions.empty.placeholder').replaceWith(response);

			contentUpdated();
		}
		else {
			ContentCollectionInstance.reloadContent();
		}

		$('.slideshowOptions.nonEmpty').unbind('click').click(function (e) {
			var $this = $(this);
			// If the parent is a slider we need to tweak our "this" reference to refer to the options handle. 
			// This came about, because we needed to use slider images to trigger options. - JE
			if ($this.parent().hasClass('cpSlider')) {
				$this = $this.closest('.widget.slideShow').siblings('.handle.options');
			}

			//Set values for global variables for slideshow.
			if ($this.attr('data-widgetID').length !== 0) {
				parentID_Slideshow = 'slideshow' + $this.attr('data-widgetID');
			}
			callbackfnSlideshowSave = null;
			var pageID = ContentCollectionInstance.PageID;
			var moduleID = ContentCollectionInstance.ModuleID;
			var qs = '?pageID=' + pageID + '&moduleID=' + moduleID;
			//Set slideshow widgetID
			ContentCollectionInstance.SlideshowWidgetID = $this.siblings('.widgetID').val();
			$popUp_Slideshow = openCpModal({
				title: 'Slideshow',
				className: 'newCP adminWrap cpPopOver admin modalSlideshow',
				isFrontEnd: false,
				useIframe: false,
				draggable: true,
				url: '/Slideshow/SlideshowConfiguration/' + $this.siblings('.slideShow').find('.hdnSlideshowUniqueID').val() + qs
			});
		});

		$('.slideshowOptions.empty').unbind('click').click(function (e) {
			var $this = $(this);
			parentID_Slideshow = $this.parents('.slideShow').attr('id');
			var pageID = ContentCollectionInstance.PageID;
			var moduleID = ContentCollectionInstance.ModuleID;
			var qs = '?pageID=' + pageID + '&moduleID=' + moduleID;
			ContentCollectionInstance.SlideshowWidgetID = $(this).parents('.slideShow').attr('data-widgetID');
			$popUp_Slideshow = openCpModal({
				title: 'Slideshow',
				className: 'newCP adminWrap cpPopOver admin modalSlideshow',
				isFrontEnd: false,
				useIframe: false,
				draggable: true,
				url: '/Slideshow/SlideshowConfiguration/' + $(this).next('.hdnSlideshowUniqueID').val() + qs
			});
		});
	}

	(function (){
		const widgetHandlers = function () {
			var hasEditRights = false;
			if (window.File && window.FileList && window.FileReader && hasEditRights) {
				var SlideshowWidget = 3;
				makeWidgetAreaDroppable('dd5a16fd-f258-4607-9214-4ce1bae38b87', $('#slideshow' + 'dd5a16fd-f258-4607-9214-4ce1bae38b87'), SlideshowWidget, true, SlideshowWidgetCallback);
			}

			if(hasEditRights)
				browserVersionNotCompatibleWithDragDropTextUpdate($('#slideshowPlaceholder' + 'dd5a16fd-f258-4607-9214-4ce1bae38b87'), 'Click to start adding images.');
		};

		if (document.readyState === "complete"
			|| document.readyState === "loaded"
			|| document.readyState === "interactive") {
			widgetHandlers();
			return;
		}

		document.addEventListener("DOMContentLoaded", widgetHandlers);		
	})();