$(document).ready(function(){
    $(".showFeedback").click(function(){
      $("#blockdisplay4").css("display", "block");
      $("#hp-reviews-sliding").addClass("is-shown");
      return false;
    })

    $(".hideFeedback").click(function(){
      $("#blockdisplay4").css("display", "none");
      $("#hp-reviews-sliding").removeClass("is-shown");
      return false;
    })
  })