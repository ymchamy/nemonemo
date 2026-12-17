$(document).ready(function(){
  $(document).on('click','.show_more',function(){
    var ID = $(this).attr('id');
    $('.show_more').hide();
    $('.loding').show();
    $.ajax({
      type:'POST',
      url:'ajax_more.php',
      data:'id='+ID,
      success:function(html){
$('.show_more_main').hide();
        $('#show_more_main'+ID).remove();
        $('.main-bar-test').hide();
        $('.outbreaks-info').append(html);
      }
    });
    
  });
});
function copyClipboard() {
  /* Get the text field */
  var copyText = document.getElementById("embed_copy");

  /* Select the text field */
  copyText.select();
  copyText.setSelectionRange(0, 99999); /*For mobile devices*/

  /* Copy the text inside the text field */
  document.execCommand("copy");

  /* Alert the copied text */
 // alert("Copied the text: " + copyText.value);
}