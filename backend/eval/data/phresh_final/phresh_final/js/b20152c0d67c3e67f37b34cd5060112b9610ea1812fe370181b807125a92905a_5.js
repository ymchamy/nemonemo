var ipsDebug = false;		
	
		var CKEDITOR_BASEPATH = '//botsauce.org/forum/applications/core/interface/ckeditor/ckeditor/';
	
		var ipsSettings = {
			
			
			cookie_path: "/forum/",
			
			cookie_prefix: "ips4_",
			
			
			cookie_ssl: true,
			
            essential_cookies: ["oauth_authorize","member_id","login_key","clearAutosave","lastSearch","device_key","IPSSessionFront","loggedIn","noCache","hasJS","cookie_consent","cookie_consent_optional","referred_by","forumpass_*","cm_reg","location","currency","guestTransactionKey"],
			upload_imgURL: "",
			message_imgURL: "",
			notification_imgURL: "",
			baseURL: "//botsauce.org/forum/",
			jsURL: "//botsauce.org/forum/applications/core/interface/js/js.php",
			csrfKey: "3e917f8beae171632175c6a096dfd84f",
			antiCache: "bade5b99e51722420020",
			jsAntiCache: "bade5b99e51747487193",
			disableNotificationSounds: true,
			useCompiledFiles: true,
			links_external: true,
			memberID: 0,
			lazyLoadEnabled: true,
			blankImg: "//botsauce.org/forum/applications/core/interface/js/spacer.png",
			googleAnalyticsEnabled: true,
			matomoEnabled: false,
			viewProfiles: true,
			mapProvider: 'none',
			mapApiKey: '',
			pushPublicKey: null,
			relativeDates: true
		};
		
		
		
		
			ipsSettings['maxImageDimensions'] = {
				width: 1500,
				height: 1000
			};