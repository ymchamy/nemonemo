if(typeof(AZ_UID_SET)=='undefined')
	{
		var _aaq = window._aaq || (window._aaq = []);
		if(typeof(AZ_UID)!='undefined')
		{
			_aaq.push(['setUser', AZ_UID]);
		}
		else
		{
			_aaq.push(['setUser', null]);
		}
		if(typeof(AZ_EMAIL)!='undefined')
		{
			_aaq.push(['setCustomField', 'userEmail', decodeURIComponent(AZ_EMAIL), 'request']);
		}
		else
		{
			_aaq.push(['setCustomField', 'userEmail', null, 'request']);
		}
	}