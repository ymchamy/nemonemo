function checkSubscribe(){
    if(location.search.indexOf('customer_posted=true') == -1) return false;
    $('.tt-modal-subsribe-good').find('span').html('You have successfully subscribed!');
    $('#ModalSubsribeGood').modal('show');
    setTimeout(function(){window.history.pushState("", "", location.pathname)}, 100);
  }
  function checkSended(){
    if(location.search.indexOf('contact_posted=true') == -1) return false;
    $('.tt-modal-subsribe-good').find('span').html('Thanks for contacting us. We&#39;ll get back to you as soon as possible.');
    $('#ModalSubsribeGood').modal('show');
    setTimeout(function(){window.history.pushState("", "", location.pathname)}, 100);
  }  
  window.addEventListener('DOMContentLoaded', function() {
    checkSubscribe();
    checkSended();
  });