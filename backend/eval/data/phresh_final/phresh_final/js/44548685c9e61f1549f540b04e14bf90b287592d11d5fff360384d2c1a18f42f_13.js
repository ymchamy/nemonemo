$(document).ready(function(){

var current_fs, next_fs, previous_fs; //fieldsets
var opacity;
var current = 1;
var steps = $("fieldset").length;
 
//   console.log(steps);
//   alert(steps);
setProgressBar(current);

$(".next").click(function(){

current_fs = $(this).parent();
next_fs = $(this).parent().next();

//Add Class Active
$("#progressbar li").eq($("fieldset").index(next_fs)).addClass("active");

//show the next fieldset
next_fs.show();
//hide the current fieldset with style
current_fs.animate({opacity: 0}, {
step: function(now) {
// for making fielset appear animation
opacity = 1 - now;
// console.log(opacity);

current_fs.css({
'display': 'none',
'position': 'relative'
});
next_fs.css({'opacity': opacity});
},
duration: 500
});

setProgressBar(++current);
// console.log(current);
});

$(".previous").click(function(){

current_fs = $(this).parent();
previous_fs = $(this).parent().prev();

//Remove class active
$("#progressbar li").eq($("fieldset").index(current_fs)).removeClass("active");

//show the previous fieldset
previous_fs.show();

//hide the current fieldset with style
current_fs.animate({opacity: 0}, {
step: function(now) {
// for making fielset appear animation
opacity = 1 - now;

current_fs.css({
'display': 'none',
'position': 'relative'
});
previous_fs.css({'opacity': opacity});
},
duration: 500
});
setProgressBar(--current);
});

function setProgressBar(curStep){
var percent = parseFloat(100 / steps) * curStep;
percent = percent.toFixed();
$(".progress-bar")
.css("width",percent+"%")
}

$(".submit").click(function(){
return true ;
})

});
   
// $("#saves").attr("disabled",true);
// var toValidate = $('#fname, #lname, #phone, #email'),
//     valid = false;
//     valids = false;
// toValidate.keyup(function () {
//     if ($(this).val().length > 0) {
//         $(this).data('valid', true);
//     } else {
//         $(this).data('valid', false);
//     }
//     $i=0;
//     toValidate.each(function () {
//         if ($(this).data('valid') == true) {
//             if($i == 3){
//                 var email = $('#email').val();
//                     var re = /\S+@\S+\.\S+/;
//                     var res = re.test(email);
//                 if(res){
//                     valids = true;
//                 }else{
//                     valids = false;
//                 }
//             }
//             else{
//                 valid = true;
//             }
//         } else {
//             valid = false;
//         }
//         $i++;
//     });
//     if (valid === true && valids === true) {
//         $("#saves").prop('disabled', false);
//     } else {
//         $("#saves").prop('disabled', true);
//     }
// });