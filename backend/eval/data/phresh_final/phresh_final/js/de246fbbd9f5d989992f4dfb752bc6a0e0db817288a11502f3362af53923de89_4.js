$(document).ready(function() {

	$('#fb-real').hide();
	$('#gp-real').hide();
	$('#fb-preview').one('mouseenter', function() {
		window.fbAsyncInit = function() {
	    	FB.init({ appId: '100144003399839',  xfbml: true, version: 'v2.1', cookie: true});
  		};
		(function(d, s, id){
	    	var js, fjs = d.getElementsByTagName(s)[0];
	    	if (d.getElementById(id)) {return;}
	    	js = d.createElement(s); js.id = id;
	    	js.src = "//connect.facebook.net/de_DE/sdk.js";
	    	fjs.parentNode.insertBefore(js, fjs);
	   	}(document, 'script', 'facebook-jssdk'));
  			$('#fb-preview').remove();
  			$('#fb-real').show();
	});

	$('#gp-preview').one('mouseenter', function() {
		window.___gcfg = {lang: 'de'};
		(function() {
			var po = document.createElement('script'); po.type = 'text/javascript'; po.async = true;
			po.src = '//apis.google.com/js/plusone.js';
			var s = document.getElementsByTagName('script')[0]; s.parentNode.insertBefore(po, s);
		})();
  			$('#gp-preview').remove();
  			$('#gp-real').show();
	});



});