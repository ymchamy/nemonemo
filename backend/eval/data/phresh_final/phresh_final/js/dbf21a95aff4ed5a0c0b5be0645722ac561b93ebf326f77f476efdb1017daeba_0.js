// <![CDATA[
	/* Set data-bs-theme early to prevent FOUC */
	{
		let t = localStorage.getItem("az_theme") || "system";
		let d = window.matchMedia("(prefers-color-scheme: dark)").matches;
		document.documentElement.setAttribute(
		"data-bs-theme",
		t === "dark" || (t === "system" && d) ? "dark" : "light"
		);
	}
	// ]]>