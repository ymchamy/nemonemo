(function () {
  window.addEventListener('DOMContentLoaded', function() {
    



    let url_error_msg = moi.getUrlParam('_error_message');
    if(url_error_msg){
      alert(url_error_msg)
      history.replaceState(null, null, moi.removeParam('_error_message',location.href));
    }
   

  })
  
})()