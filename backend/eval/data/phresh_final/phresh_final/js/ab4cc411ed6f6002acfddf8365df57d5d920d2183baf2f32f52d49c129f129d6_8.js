(function() {
            "use strict";
            try {
                try
            {   var trackerData;
                var trackerDataWoodford;
                const api2 = window.player_instance_dc562184b1b84b898e181f8cd394b728;
                api2.on('adImpression',function(data){
                    if(data.adSourceData.adId === '56445225-357b-4728-847b-5ff007dddc2d' || data.adSourceData.adId === 'eff225cb-dc0b-40d0-82aa-c6343d2f513d'){
                        trackerData.impressionTrackers.forEach(function(el){
                            const img = new Image();
                            img.src = el.url;
                        });
                    }
                    if(data.adSourceData.adId === '25fa169b-d527-4939-97cb-91bac272368f' || data.adSourceData.adId === '72f84310-19a9-4d07-8377-93efafcbdaae' || data.adSourceData.adId ==='72f84310-19a9-4d07-8377-93efafcbdaae'){
                        trackerDataWoodford.impressionTrackers.forEach(function(el){
                            const img = new Image();
                            img.src = el.url;
                        });
                    }
                });
                api2.on('bid',function(data){
                    if(data.advertiserLineItemId === 'e021c805-a361-483c-b11c-5142342d87ef'){
                        trackerData = data;
                        api2.updateJsQueryTargeting({audiance:'enable'})
                    }
                    if(data.advertiserLineItemId === 'bbdf1792-fd92-4ab1-8452-763fd8603818'){ // woodford targeting
                        trackerDataWoodford = data;
                        api2.updateJsQueryTargeting({audiance_woodford:'enable'})
                    }
                });
            } catch(e){}; const PLAYER_INSTANCE = window.player_instance_dc562184b1b84b898e181f8cd394b728;


PLAYER_INSTANCE.on('adImpression', ()=>{
	/*var outClose = top.document.querySelector('.cnx-out-close');
    outClose.classList.add('cnxShow');
    outClose.addEventListener('click', ()=>{
    PLAYER_INSTANCE.destroy();
      outClose.classList.remove('cnxShow');
    })*/
  cnxPlayerWrapper.children[0].classList.add('cnx-always-floating');
  cnxPlayerWrapper.children[0].classList.add('cnx-float');
  top.document.querySelector('.moveThis').classList.remove('cnxForceHeight');
})

PLAYER_INSTANCE.on('adCompleted100', ()=>{
  cnxPlayerWrapper.children[0].classList.remove('cnx-always-floating');
  cnxPlayerWrapper.children[0].classList.remove('cnx-float');
  /*var outClose = top.document.querySelector('.cnx-out-close');
  outClose.classList.remove('cnxShow');*/
  top.document.querySelector('.moveThis').classList.add('cnxForceHeight');
})

PLAYER_INSTANCE.on('adSkipped ', ()=>{
  cnxPlayerWrapper.children[0].classList.remove('cnx-always-floating');
  cnxPlayerWrapper.children[0].classList.remove('cnx-float');
  //var outClose = top.document.querySelector('.cnx-out-close');
  outClose.classList.remove('cnxShow');
  top.document.querySelector('.moveThis').classList.add('cnxForceHeight');
})

let playerSize = PLAYER_INSTANCE.getSize();

let cnxPlayerWrapper = document.getElementById('ptcnxplayer');
if (!cnxPlayerWrapper || !cnxPlayerWrapper.children[0]) {
  return
}
let cnxPlayer = cnxPlayerWrapper.children[0];

//let placeWidthDesktop = window.innerWidth - playerSize.width - 15 - 30;
let placeWidthDesktop = 10;
let placeHeightDesktop = 15;

//let placeWidthMobile = window.innerWidth - (window.innerWidth * 0.6) - 15;
let placeWidthMobile = 15;
let placeHeightMobile = 15;



if (cnxPlayer.className.includes('in-mobile')){
    cnxPlayer.style.transform = 'translate(' + placeWidthMobile + 'px, ' + placeHeightMobile + 'px)';
} else {
  cnxPlayer.style.transform = 'translate(' + placeWidthDesktop + 'px, ' + placeHeightDesktop + 'px)';
}

cnxPlayer.style.setProperty("z-index", "100000", "important");
            }catch(e){
                console.warn('---CnxCustomApiError---');
                console.warn(e.message);
            }
          })()