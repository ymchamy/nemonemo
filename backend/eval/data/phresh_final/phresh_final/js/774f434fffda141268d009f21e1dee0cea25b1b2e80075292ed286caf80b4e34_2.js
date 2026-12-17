// Create and inject the <script> tag into the HTML
    var s = document.createElement("script");
    s.type = "text/javascript";
    s.async = true;
    s.src = "https://d1mj578wat5n4o.cloudfront.net/sitecore-engage-v.1.3.0.min.js";
    var x = document.querySelector("script");
    x.parentNode.insertBefore(s, x);

   
    // Initialize the Engage JavaScript Library
    s.addEventListener("load", function () {
      var settings = {
        clientKey: "mhp8uu7sh1crf8011b0jpj4l2bwdpk1i",
        targetURL: "https://api-engage-us.sitecorecloud.io",
        pointOfSale: "home",
        cookieDomain: ".medstarhealth.org",
        cookieExpiryDays: 365,
        forceServerCookieMode: false,
       includeUTMParameters: true,
        webPersonalization: true
    };
       
    window.Engage.init(settings).then(function (result) {
      engage = result;
 
      // Send a VIEW event
      var event = {
        channel: "WEB",
        language: "EN",
        currency: "USD",
        page: "{{Page Path}}"
      };
    // engage.pageView(event);
    });
  });