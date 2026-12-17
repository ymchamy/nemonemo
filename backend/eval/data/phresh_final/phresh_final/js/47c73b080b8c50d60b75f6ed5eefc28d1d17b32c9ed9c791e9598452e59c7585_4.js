if ('serviceWorker' in navigator) {
   const version = '1.8.177';
   navigator.serviceWorker.register( '/serviceworker.js?version=' + version, { scope: '/' });
   // Setup a listener to track Add to Homescreen events.
   window.addEventListener( 'beforeinstallprompt', function(e){
     e.userChoice.then( function(choiceResult){
       ga('send', 'event', 'PWA', choiceResult.outcome);
     });
   });
 }