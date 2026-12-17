function uploadproof () {
					
					bookingnr = "zl9whnkij2siepgsfh0jmli5ep2hvq";
					
					processurl = 'res/php/upload_image.php?fl='+bookingnr;
							
						var fd = new FormData();
						var files = $('#fileToUpload')[0].files[0];
						fd.append('file',files);
							
							$.ajax({
							url: processurl, // point to server-side PHP script 
							dataType: 'text',  // what to expect back from the PHP script, if anything
							cache: false,
							contentType: false,
							processData: false,
							data: fd,                         
							type: 'post',
							success: function(data){
								//console.log(data); // display response from the PHP script, if any
								if(data != 0){
								   // $("#img").attr("src",data); 
								   // $(".preview img").show(); // Display image element
								   $('#loadingSpinnerSuccess').removeClass("hide");
								   $('#loadingSpinner').addClass("hide");
								   
								   
								   	delaytime = 2000;				
									setTimeout(function () {$( "#confirm-payment-modal" ).addClass("hide");}, delaytime);
								   	delaytime = 4000;				
									setTimeout(function () {$('.coronavirus-main-funnel-banner').addClass("hide");}, delaytime);								   
								   
								   
								   
								}else{
									//alert('file not uploaded');
								}
								
								
								
							}
						 });
					}