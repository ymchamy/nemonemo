$(document).ready(function () {
			try {
				$(".widgetSearchButton.widgetSearchButtone82df3c1-2efd-4fe6-9b2a-177909e52dce").click(function (e) {
				e.preventDefault();
					if (false||$("#ysnSearchOnlyDepte82df3c1-2efd-4fe6-9b2a-177909e52dce").is(':checked'))
					{
						doWidgetSearch($(this).siblings(".widgetSearchBox").val(), Number(0));
					}
					else {
						doWidgetSearch($(this).siblings(".widgetSearchBox").val(), 0);
					}
			});
			$("#searchFielde82df3c1-2efd-4fe6-9b2a-177909e52dce").keypress(function (e) {
				if (window.clipboardData) {
					if (e.keyCode === 13) {
						if ($("#ysnSearchOnlyDepte82df3c1-2efd-4fe6-9b2a-177909e52dce").is(':checked') || false) {
								doWidgetSearch($(this).val(), Number(0));
							} else {
								doWidgetSearch($(this).val(), 0);
							}
						return false;
					}
				} else {
					if (e.which === 13) {
						if ($("#ysnSearchOnlyDepte82df3c1-2efd-4fe6-9b2a-177909e52dce").is(':checked') || false) {
								doWidgetSearch($(this).val(), Number(0));
							} else {
								doWidgetSearch($(this).val(), 0);
							}
						return false;
					}
				}
				return true;
			});

				if (true) {
					var currentRequest = null;
					var $searchField = $("#searchFielde82df3c1-2efd-4fe6-9b2a-177909e52dce").autocomplete({
						source: function (request, response) {
							currentRequest = $.ajax({
								url: '/Search/AutoComplete' + ($("#ysnSearchOnlyDepte82df3c1-2efd-4fe6-9b2a-177909e52dce").is(':checked') || false? '?departmentId=0' : ''),
								dataType: "json",
								timeout: 10000,
								beforeSend: function () {
									if (currentRequest != null) {
										currentRequest.abort();
									}
								},
								data:
								{
									term: request.term,
								},
								success: function (data) {
									response(data);
									$('.autoCompleteError').remove();
								},
								error: function (xmlhttprequest, textstatus, message) {
									if (textstatus === "timeout") {
										if ($("#searchFielde82df3c1-2efd-4fe6-9b2a-177909e52dce").siblings('.autoCompleteError').length == 0)
											$('<span class="autoCompleteError"><p class="alert error">Search autocomplete is currently not responding. Please try again later.</p></span>').insertAfter($("#searchFielde82df3c1-2efd-4fe6-9b2a-177909e52dce"));
									}
								}
							});
						},
						html: true,
						delay: 500,
						select: function (event, ui) {
							$(this).val(ui.item.value);
							$(this).next().click();
						}
					});

					$searchField.data("ui-autocomplete")._renderItem = function (ul, item) {
						return $("<li class=\"itemList\"></li>")
							.data("ui-autocomplete-item", item)
							.append("<a>" + item.label + "</a>")
							.appendTo(ul);
					};
}
}
			catch(e) {} //we're going to eat this error. Autocomplete won't work but we dont wan't to break anything else on the page.
		});