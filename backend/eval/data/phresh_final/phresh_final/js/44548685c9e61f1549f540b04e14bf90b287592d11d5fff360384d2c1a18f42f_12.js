$(document).ready(function(){
        $(".next").attr("disabled", true);
        //  $(".saves").attr("disabled", true);
    $('.radio-group1 .radio1').click(function(){
    $(this).parent().find('.radio1').removeClass('selected1');
    $(this).addClass('selected1');
    var val = $(this).attr('data-value');

           $("#next1").attr("disabled", false);

    $(this).parent().find('input').val(val);
});
    $('.radio-group2 .radio2').click(function(){
    $(this).parent().find('.radio2').removeClass('selected2');
    $(this).addClass('selected2');
    var val = $(this).attr('data-value');
    //alert(val);
      $("#next2").attr("disabled", false);
    $(this).parent().find('input').val(val);
});
   $('.radio-group3 .radio3').click(function(){
    $(this).parent().find('.radio3').removeClass('selected3');
    $(this).addClass('selected3');
    var val = $(this).attr('data-value');
    //alert(val);
      $("#next3").attr("disabled", false);
    $(this).parent().find('input').val(val);
});
$('.radio-group4 .radio4').click(function(){
    $(this).parent().find('.radio4').removeClass('selected4');
    $(this).addClass('selected4');
    var val = $(this).attr('data-value');
    //alert(val);
      $(".next").attr("disabled", false);   
    //   $(".saves").attr("disabled", true);
     $(this).parent().find('input').val(val);
}); 
});