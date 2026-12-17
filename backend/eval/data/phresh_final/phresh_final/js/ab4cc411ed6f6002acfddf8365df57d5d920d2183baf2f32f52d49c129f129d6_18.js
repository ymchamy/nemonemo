var atsScript = document.createElement('script');
          atsScript.onload = function() {
            window.ats.start({
              "placementID": 1336,
              "storageType": "localStorage",
              "detectionType": "scrapeAndUrl",
              'urlParameter': 'env',
              "cssSelectors": [
                  "input[type=text]",
                  "input[type=email]"
              ],
              "logging": "error",
                          });
		      };
		      atsScript.src = 'https://ats.rlcdn.com/ats.js';
		      document.body.appendChild(atsScript);