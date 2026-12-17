var venntov_googleVals = "";
	if (venntov_googleVals !== "") {
		document.querySelectorAll("[name='google']").forEach(e => e.remove());
		var venntov_googleMeta = document.createElement('meta');
		venntov_googleMeta.name = "google";
		venntov_googleMeta.content = venntov_googleVals;
		var venntov_head = document.head;
		venntov_head.appendChild(venntov_googleMeta);
	}