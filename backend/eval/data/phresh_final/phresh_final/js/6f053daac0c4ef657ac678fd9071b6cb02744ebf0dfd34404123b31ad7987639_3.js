/*<![CDATA[*/
var setFriendlyCaptchaSolution = function (dataValue) {   try {       Wicket.Ajax.post({u:'./sign-in?0-1.0-signInPanel-signInForm-captcha&l=de', ep:{ data: dataValue}});   } catch (e) {     console.error(e)   }}
/*]]>*/