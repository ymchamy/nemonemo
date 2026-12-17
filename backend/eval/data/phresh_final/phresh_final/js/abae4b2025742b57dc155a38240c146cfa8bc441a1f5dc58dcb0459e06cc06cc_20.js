var langify = window.langify || {};
  var customContents = {};
  var customContents_image = {};
  var langifySettingsOverwrites = {};
  var defaultSettings = {
    debug: false,               // BOOL : Enable/disable console logs
    observe: true,              // BOOL : Enable/disable the entire mutation observer (off switch)
    observeLinks: false,
    observeImages: true,
    observeCustomContents: true,
    maxMutations: 5,
    timeout: 100,               // INT : Milliseconds to wait after a mutation, before the next mutation event will be allowed for the element
    linksBlacklist: [],
  };

  if(langify.settings) { 
    langifySettingsOverwrites = Object.assign({}, langify.settings);
    langify.settings = Object.assign(defaultSettings, langify.settings); 
  } else { 
    langify.settings = defaultSettings; 
  }

  langify.settings.theme = null;
  langify.settings.switcher = null;
  if(langify.settings.switcher === null) {
    langify.settings.switcher = {};
  }
  langify.settings.switcher.customIcons = null;

  langify.locale = langify.locale || {
    country_code: "CA",
    language_code: "en",
    currency_code: null,
    primary: true,
    iso_code: "en",
    root_url: "\/",
    language_id: "ly6970",
    shop_url: "https:\/\/www.blundstone.ca",
    domain_feature_enabled: null,
    languages: [{
        iso_code: "en",
        root_url: "\/",
        domain: null,
      },{
        iso_code: "fr",
        root_url: "\/fr",
        domain: null,
      },]
  };

  // Disable link correction ALWAYS on languages with mapped domains
  
  if(langify.locale.root_url == '/') {
    langify.settings.observeLinks = false;
  }


  function extractImageObject(val) {
    if(!val || val == '') return false;
    var val = val;

    // Handle src-sets
    if(val.search(/([0-9]+w?h?x?,)/gi) > -1) {
      val = val.split(/([0-9]+w?h?x?,)/gi)[0];
    }

    var hostBegin = val.indexOf('//') ? val.indexOf('//') : 0;
    var hostEnd = val.lastIndexOf('/') + 1;
    var host = val.substring(hostBegin, hostEnd);      
    var afterHost = val.substring(hostEnd, val.length);

    var url = val;
    var file = ''; 
    var name = ''; 
    var type = '';
    afterHost = afterHost.substring(0, (afterHost.indexOf("#") == -1) ? afterHost.length : afterHost.indexOf("#"));
    afterHost = afterHost.substring(0, (afterHost.indexOf("?") == -1) ? afterHost.length : afterHost.indexOf("?"));
    name = afterHost.replace(/(_[0-9]+x[0-9]*|_{width}x|_{size})?(_crop_(top|center|bottom|left|right))?(@[0-9]*x)?(\.progressive)?\.(png\.jpg|jpe?g|png|gif|webp)/gi, "");

    if(afterHost.search(/(\.png\.jpg|\.jpg\.jpg)/gi) > -1) {
      type = afterHost.substring(afterHost.search(/(\.png\.jpg|\.jpg\.jpg)/gi)+1, afterHost.length);
    } else {
      type = afterHost.substring(afterHost.lastIndexOf('.')+1, afterHost.length);
    }
    
    file = afterHost.replace(/(_[0-9]+x[0-9]*|_{width}x|_{size})?(_crop_(top|center|bottom|left|right))?(@[0-9]*x)?(\.progressive)?\.(png\.jpg|jpe?g|png|gif|webp)/gi, '.'+type);

    return {
      host: host,
      name: name,
      type: type,
      file: file
    }
  }


  /* Custom Contents Section*/
  var customContents = {};

  // Images Section