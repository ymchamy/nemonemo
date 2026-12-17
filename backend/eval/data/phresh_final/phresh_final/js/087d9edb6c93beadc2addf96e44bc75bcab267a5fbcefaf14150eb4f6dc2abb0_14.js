function hexToBase64(hexstring) {
    return btoa(hexstring.match(/\w{2}/g).map(function (a) {
      return String.fromCharCode(parseInt(a, 16));
    }).join(""));
  }

  // Function to encode base64 URL
  function Base64EncodeUrl(str) {
    return str.replace(/\+/g, '-').replace(/\//g, '_').replace(/\=+$/, '');
  }

  

  function hexToBase64(hexstring) {
    return btoa(hexstring.match(/\w{2}/g).map(function (a) {
      return String.fromCharCode(parseInt(a, 16));
    }).join(""));
  }

  // Function to encode base64 URL
  function Base64EncodeUrl(str) {
    return str.replace(/\+/g, '-').replace(/\//g, '_').replace(/\=+$/, '');
  }

  

  
  
  
  
  

  // Members info
  
  
  
  
  

  

  // Members info
  
  
  
  
  

  

  
  

  


  
  
  
  
  
  
  

  let jwtPayload = "eyJhbGciOiAiSFMyNTYiLCAidHlwIjogIkpXVCJ9.DQogIHsNCiAgICAibWVtYmVyX2lkIjogIiIsDQogICAgImVtYWlsX2FkZHJlc3MiOiAiIiwNCiAgICAiZXhwIjogMTc2MDkxODM4OSwNCiAgICAiZmlyc3RfbmFtZSI6ICIiLA0KICAgIA0KICAgICJjdXN0b21fYXR0cmlidXRlcyI6IHsic2hvcGlmeV9jdXN0b21lcl9pZCI6IiJ9LA0KICAgICJsYXN0X25hbWUiOiAiIg0KICB9DQogIA";
  let jwtHexSignature = "0a0b041cd59d55c06ce28dcd8298558387e55c9d0a19c8cdce244a41c8022948";
  let base64JWTSignature = Base64EncodeUrl(hexToBase64(jwtHexSignature));
  let jwt_token = jwtPayload + "." + base64JWTSignature;

  window._zrl  =  window._zrl || [];
  var  init_data = {
    // "server": "https://docker.shopsocially.com",
    // "server": "https://automation.shopsocially.com",
    "server": "https://app.zinrelo.com",
    "version": 'v2',
    "jwt_token": jwt_token,
    "partner_id" : "bb1b45c298"

  };

  
  
    _zrl.push( [ 'init' , init_data ] );