/*elementOnLoad DOM Swizzling v3 ==>Mbox.js Extra Javascript*/
  //polls and waits for dom element to exist. requires jquery to load first
  window.elementOnLoad = function (e, l) {
      var m = jQuery(e);
      if (m.length) {
          setTimeout(function () {
              l(m);
              setTimeout(function () { }, 20)
          }, 20)
      } else {
          setTimeout(function () {
              elementOnLoad(e, l)
          }, 20)
      }
  }, addEvent = function (a) {
      var d = document,
          w = window,
          wa = w.addEventListener,
          da = d.addEventListener,
          e = 'load',
          o = 'on' + e;
      if (wa) {
          wa(e, a, false)
      } else if (da) {
          da(e, a, false)
      } else if (d.attachEvent) {
          w.attachEvent(o, a)
      }
  };
  addEvent(function () {
      setTimeout("elementOnLoad=function(){}", 5000)
  });
  //poll and wait for jquery to exist
  function defer(method) {
      if (window.jQuery) {
          method();
      } else {
          setTimeout(function () { defer(method) }, 100);
      }
  }
  defer(function () {
      if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', afterDOMLoaded);
      }
      else {
          afterDOMLoaded();
      }
      function afterDOMLoaded() {
          elementOnLoad('.h4.l-offer-heading', function (e) {
              $('.h4.l-offer-heading').after('<div class="hidden-fee-banner">No Hidden Fees! Product prices now include all applicable handling fees.</div>');
              });
      }
      
  });