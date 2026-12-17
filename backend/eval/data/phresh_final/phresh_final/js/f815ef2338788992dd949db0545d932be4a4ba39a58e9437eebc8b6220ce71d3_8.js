//<![CDATA[
var _gaq = [];

_gaq.push(['_gat._anonymizeIp']);

if (window.CookieControl.isCookieAllowed("ga")) {
    _gaq.push(['a._setAccount', 'UA-200861576-1'],
        ['a._trackPageview']
        );

    (function() {
        var ga = document.createElement('script');
        ga.type = 'text/javascript';
        ga.async = true;
        ga.src = 'https://www.google-analytics.com/ga.js';

        var s = document.getElementsByTagName('script')[0];
        s.parentNode.insertBefore(ga, s);
    })();
}
addAutomatedTracking('creator.website', track_anon);
//]]>