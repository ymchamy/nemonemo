$(document).ready(function(e) {
    $("#malaria-tab").click(function(){
//   var loc = 'Malaria'
   	// console.log('loc');
//   var newValue = loc.replace('#', '');
   var newValue = 'Malaria';

		if(newValue!=''){
	$('li.'+newValue).prev('li').css('display', 'block');
	$('li.'+newValue).next('li').css('display', 'block');
		}else{
var item1 = $( ".tabsection-7 li" )[ 1 ];
$( ".tabsection-7" ).find( item1 ).css( 'display', 'block' );	
		}
	 //initMap2();
	//initSmallmap();
	 initMap2();
});
});
function subi(contents){
    console.log('URL');
	$('.tabsection-7 li.tab-head').hide();
	$('li.'+contents).prev('li').css('display', 'block');
	$('li.'+contents).next('li').css('display', 'block');
	}