require(["jquery"], function ($) {
    $(document).ready(function () {
       var cookieValue = getCookie('mageworx_location_id');
		if(cookieValue)
		{
			$('.set-my-locaton').html('...Loading ');
			$.ajax({
                    url: 'https://www.highgrovebathrooms.com.au/highgrove_store_locator/ajax/ajax/',
                    type: 'POST',
                    isAjax: true,
                    showLoader: true,
                    data:'loc_id='+cookieValue,
                    success: function (xhr, status, errorThrown) {
                     if(xhr)
                      {
                        $('.set-my-locaton').html('Your store: '+xhr.name+', '+xhr.postcode);
                        $('.set-my-locaton-mob').html(xhr.name+', '+xhr.postcode);
                      }
                    },
                    error: function (xhr, status, errorThrown) {
                      
                    }
              });
		}
    });
})
function getCookie(cname) {
  var name = cname + "=";
  var ca = document.cookie.split(';');
  for(var i = 0; i < ca.length; i++) {
      var c = ca[i];
      while (c.charAt(0) == ' ') {
          c = c.substring(1);
      }
      if (c.indexOf(name) == 0) {
          return c.substring(name.length, c.length);
      }
  }
  return "";
}