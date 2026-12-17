var acc = document.getElementsByClassName("fff-accordion");
var i;

for (i = 0; i < acc.length; i++) {
  acc[i].addEventListener("click", function() {
    /* Toggle between adding and removing the "active" class,
    to highlight the button that controls the panel */
    this.classList.toggle("fff-active");

    /* Toggle between hiding and showing the active panel */
    var panel = this.nextElementSibling;
    if (panel.style.display === "block") {
      panel.style.display = "none";
    } else {
      panel.style.display = "block";
    }
  });
}



// ** icona youtube
 // img youtube su video gallery home
 jQuery('.fff-video-loop .pt-cv-content-item > a').each(function(){
    jQuery(this).append('<div class="fff-icona-yt-div"><img class="fff-yt-icon" src="/wp-content/themes/twentytwenty-child/assets/img/yt-fff.svg" style="opacity:1;display:block !important;width:70px;" /></div>');
  });