window.fbAsyncInit = function() {
    // init the FB JS SDK
    FB.init({    
      appId      : 1254214971260561,                        
      status     : true,                                 
      xfbml      : true                                  
    });

  };
 
  // Load the SDK asynchronously
  (function(d, s, id){
     var js, fjs = d.getElementsByTagName(s)[0];
     if (d.getElementById(id)) {return;}
     js = d.createElement(s); js.id = id;
     js.src = "//connect.facebook.net/en_US/all.js";
     fjs.parentNode.insertBefore(js, fjs);
   }(document, 'script', 'facebook-jssdk'));

function FBShareOp(ids){
  var name = jQuery(".name-"+ids).val();
  var desc = jQuery(".desc-"+ids).val();
  var imgs = jQuery(".imgs-"+ids).val();
  var urls = jQuery(".urls-"+ids).val();
  var product_name   = name;
  var description    = desc;
  var share_image    = imgs;
  var share_url    = urls;  
  var share_capt     = urls;

  	description = description.replace(urls, '');

    FB.ui({
        method: 'feed',
        name: product_name,
        link: share_url,
        picture: share_image,
        caption: share_capt,
        description: description

    }, function(response) {
        if(response && response.post_id){}
        else{}
    });

}
function mailShareOp(ids){
  var name = jQuery(".name-"+ids).val();
  var desc = jQuery(".desc-"+ids).val();
  var imgs = jQuery(".imgs-"+ids).val();
  var urls = jQuery(".urls-"+ids).val(); 
//   modal.style.display = "block";
    $('#po_title').val(name);
     $('#po_url').val(urls);
     $('#shcesc').val(desc);
}