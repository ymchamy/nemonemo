/* <![CDATA[ */
jQuery(document).ready(function() {
jQuery(".c2b7975919d9e2632a708e62f924e08d").click(function() {
jQuery.post(
"https://medical-symptoms.net/wp-admin/admin-ajax.php", {
"action": "quick_adsense_onpost_ad_click",
"quick_adsense_onpost_ad_index": jQuery(this).attr("data-index"),
"quick_adsense_nonce": "2615c7fb9d",
}, function(response) { }
);
});
});
/* ]]> */