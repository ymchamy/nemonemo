var googletag = googletag || {};
            googletag.cmd = googletag.cmd || [];

            window._queueAdFn = function(fn) {
              if (window.pbjs && pbjs.que) {
                pbjs.que.push(function() {
                  googletag.cmd.push(function () {
                    fn();
                  });
                });
              } else {
                googletag.cmd.push(function () {
                  fn();
                });
              }
            };