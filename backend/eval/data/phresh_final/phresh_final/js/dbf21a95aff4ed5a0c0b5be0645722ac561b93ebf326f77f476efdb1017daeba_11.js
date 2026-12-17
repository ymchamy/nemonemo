{
		let az_chatbot_thisScript = document.getElementsByTagName ('script')[document.getElementsByTagName ('script').length - 1];
		let script = document.createElement("script");
		script.id = "chatbot";
		script.async=true;
		script.defer=true;
		script.type = "text/javascript";
		script.onload = initEmbeddedMessaging;
		script.src = "https://invaluable.my.site.com/ESWLiveChatforAuctionZ1711146034745/assets/js/bootstrap.min.js";
		az_chatbot_thisScript.parentNode.insertBefore (script, az_chatbot_thisScript);
}