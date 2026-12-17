currentuser.onUserLoad( (e) => {
    let user = e.detail.userinfos;

    // Qiota onBoard
    if(document.getElementsByClassName('qiota_onboard').length <= 0) {
      var onboard = document.createElement('div');
      onboard.classList.add('qiota_onboard');
      document.body.insertBefore(onboard, null);
    }

    window.q_token = "Fo1TsQ7LD8"; // required
    window.didomiOnReady = window.didomiOnReady || []; //consentement

    if(document.getElementsByClassName('content-article').length > 0 ) {
      window.q_content_class = ".content-article"; // #id or .class required -> contenus
    }
    window.q_logged = user.loggedin; // true or false in boolean, required
    window.q_subscribed =  ( typeof user.abonne_print !== 'undefined' &&  user.abonne_print === true) ? true : false; // true or false in boolean, required
    window.q_ressource_uri = window.location.origin+window.location.pathname; // required;

    var isConsentQiota = false;
    window.didomiOnReady.push(function (Didomi) {
      console.log('qiota didomi');
      Didomi.getObservableOnUserConsentStatusForVendor('c:qiota-hUYHKww2').subscribe(function (consent)   {
        console.log('consent',consent);
        if (consent)
        {
          isConsentQiota = true;
        }
      });
    });


    window.qiota = document.createElement('script');
    window.qiota.type = 'text/javascript';

    window.qiota.src = 'https://static.qiota.com/assets/getQiota.js';

    (document.getElementsByTagName('head')[0]||document.getElementsByTagName('body')[0]||document.getElementsByTagName('script')[0].parentNode).insertBefore(window.qiota, null);
    window.qiota.addEventListener("load", function(event) {
      console.log( 'cms qiota : onload' );
      console.log( 'cms q_content_class', window.q_content_class );
      // Qiota paywall

      pagedatas = (document.body.dataset.pagedatas)? JSON.parse( document.body.dataset.pagedatas ) : {};

      pagePremium = (pagedatas.premium) ? pagedatas.premium : 0  ;
      pageIsContent = (pagedatas.pagetype && pagedatas.pagetype == "content") ? 1 : 0;


      if(pageIsContent == 1)
      {
        if(pagePremium == 1 || (pagePremium == 0 && isConsentQiota == true)){
          setupQiota(function (response) {
            if (!response) {
              console.log('Qiota error :', response);
              return ;
            }
            console.log('Qiota init :', response);
          });
        }

      }


      // Qiota onBoard
      renderQiotaOnboard(window.q_token);
    });
  });