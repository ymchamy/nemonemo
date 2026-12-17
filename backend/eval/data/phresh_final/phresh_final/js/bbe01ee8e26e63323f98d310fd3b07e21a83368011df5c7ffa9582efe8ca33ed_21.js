var _tvq = window._tvq = window._tvq || [];
            (function() {
                var u = (("https:" == document.location.protocol) ?
                    "https://collector-7865.tvsquared.com/" :
                    "http://collector-7865.tvsquared.com/");
                _tvq.push(['setSiteId', "TV-27183645-1"]);
                _tvq.push(['setTrackerUrl', u + 'tv2track.php']);
                _tvq.push([function() {
                    this.deleteCustomVariable(5, 'page')
                }]);
                _tvq.push(['trackPageView']);
                var d = document,
                    g = d.createElement('script'),
                    s = d.getElementsByTagName('script')[0];
                g.type = 'text/javascript';
                g.defer = true;
                g.async = true;
                g.src = u + 'tv2track.js';
                s.parentNode.insertBefore(g, s);
            })();