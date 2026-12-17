function sm_htmldecode(str) {
		var txt = document.createElement('textarea');
		txt.innerHTML = str;
		return txt.value;
	}

	var venntov_title = sm_htmldecode("Blundstone Canada | Pull-On Comfort Since 1870");
	var venntov_description = sm_htmldecode("Shop the official Blundstone Canada store for legendary Australian boots. Discover the widest selection of Chelsea boots for men, women, and kids.");
	
	if (venntov_title != '') {
		document.title = venntov_title;	
	}
	else {
		document.title = "Blundstone Canada | Chelsea Boots for Men, Women and Kids";	
	}

	if (document.querySelector('meta[name="description"]') == null) {
		var venntov_desc = document.createElement('meta');
		venntov_desc.name = "description";
		venntov_desc.content = venntov_description;
		var venntov_head = document.head;
		venntov_head.appendChild(venntov_desc);
	} else {
		document.querySelector('meta[name="description"]').setAttribute("content", venntov_description);
	}