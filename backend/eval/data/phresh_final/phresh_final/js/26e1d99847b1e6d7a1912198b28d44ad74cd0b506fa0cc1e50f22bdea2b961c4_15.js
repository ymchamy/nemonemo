jQuery(function($){
	$.each($('#presbyety-votes-tab td'), function(){
		if($(this).text() == 'Y'){
			$(this).html('<span class="vote yes">Y</span>');	
		}else if($(this).text() == "N"){
			$(this).html('<span class="vote no">N</span>');	
		}
	});
});