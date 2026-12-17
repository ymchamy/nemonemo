var freestar = freestar || {};
   freestar.queue = freestar.queue || [];

   // SF: added for FS for targeted ads on 2024-12-16
   const fs_currentURL = window.location.href; // Get the current URL
   const fs_targetURLs = [
//     "https://www.pro-football-reference.com/players/I/IngrMa01.htm",
//     "https://www.pro-football-reference.com/players/L/LeinMa00.htm",
//     "https://www.sports-reference.com/cfb/players/matt-leinart-1.html",
//     "https://fbref.com/en/players/c444465e/Tim-Howard",
//     "https://fbref.com/en/players/594d4046/Landon-Donovan",
//     "https://www.sports-reference.com/cfb/coaches/urban-meyer-1.html"
   ];
   const fs_targetAdCode = "fs101";
   // Loop through each target URL
   for (const fs_targetURL of fs_targetURLs) {
     if (fs_currentURL === fs_targetURL) {
        freestar.queue.push(function() {
          googletag.pubads().setTargeting('url', fs_targetAdCode); });
        console.log("Matching URL found:", fs_targetURL);
        break; // Exit the loop after finding a match
     }
   }
   // sf: end of 2024-12-16 add

  freestar.config = freestar.config || {};
  freestar.config.enabled_slots = [];
  freestar.initCallback = function () {
     if (freestar.config.enabled_slots.length === 0) {
        freestar.initCallbackCalled = false;
     } else {
       freestar.newAdSlots(freestar.config.enabled_slots);
     }
  }