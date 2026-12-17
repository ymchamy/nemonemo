(function() {
				window.wcAnalytics = window.wcAnalytics || {};
				const wcAnalytics = window.wcAnalytics;

				// Set common properties for all events.
				wcAnalytics.commonProps = {"blog_id":163992543,"store_id":"653c1c5a-440a-4f44-b01b-a39c0e9e9f16","ui":null,"url":"https:\/\/scnaonline.org","woo_version":"10.2.2","wp_version":"6.8.3","store_admin":0,"device":"desktop","store_currency":"USD","timezone":"America\/New_York","is_guest":1};

				// Set the event queue.
				wcAnalytics.eventQueue = [];

				// Features.
				wcAnalytics.features = {
					ch: false,
					sessionTracking: false,
					proxy: false,
				};

				wcAnalytics.breadcrumbs = ["Login"];

				// Page context flags.
				wcAnalytics.pages = {
					isAccountPage: false,
					isCart: false,
				};
			})();