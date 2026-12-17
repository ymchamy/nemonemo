// Used to toggle the menu on small screens when clicking on the menu button
	function myFunction() {
		var x = document.getElementById("navDemo");
		if (x.className.indexOf("w3-show") == -1) {
				x.className += " w3-show";
		} else { 
				x.className = x.className.replace(" w3-show", "");
		}
	}
	
	$(function(){
		
		$("#showMeHowItWorks").on('click', function(e){
			e.preventDefault();
			Swal.fire({
				imageUrl: '/images/landing/HowItWorks.jpg',
				imageAlt: '',
				confirmButtonText : "Close"
				
			});
			return false;
		});
		
		$("a[href=\"#help-info\"]").on('click', function(e){
			e.preventDefault();
			var helpInfo = new String($(this).data("helpInfo")).replace(/\[/g,'<').replace(/\]/g,'>');
			if(helpInfo){
				console.log(helpInfo);
				Swal.fire({
					type : "info",
					html : helpInfo
				});
			}
			return false;
		});
		
	});
	
	$(function(){
	
	    $("#sign-in-submit").on('click', function(){
			$.ajax({
				 url : "/index/signin"
				,data : $("form[name=sign-in-form]").serialize()
				,type : "post"
				,success : function(json){
					if(json.status==true){
						if(typeof gtag!="undefined"){
							gtag('event', 'login');
						}
						window.location = "/book";
					} else {
						Swal.fire({
							title : 'Login Failed',
							text : 'Please verify that you are using the correct email address and password.',
							type : 'error'
						});
					}
				}
				,dataType : "json"
			}); 
			return false;  
		});
		
		$("#something-submit, #isbn-submit").on('click', function(e){
			// var type = 'something';
			var term = $("#something-text").val();
			var errorTitle = 'Please enter a code!';
			if($(this).attr("id")=='isbn-submit')
			{
				// type = 'isbn';
				term = $("#isbn-text").val();
				errorTitle = 'Please enter an ISBN!';
			}
			if(term==''){
				Swal.fire({
					type: 'error',
					title: errorTitle
				});
				return;
			}
			$.ajax({
				url: 'register/search',
				data: { term : term },
				type: 'POST',
				dataType: 'JSON',
				success: function(json,resStatus){
					if(json.status=='redirect'){
						window.location = json.url;
						return;
					} else if(json.status=='need-subscription'){
						doNeedSubscriptionModals(json.section.Edition_ID);
						return;
					} else if(json.status=='isbn'){
						if(json.editionId){
							window.location = '/register/purchase/'+json.editionId;
							return;
						}
					}
					Swal.fire({
						type: 'info',
						title : 'We\'re sorry!',
						html: [
							'<p style="text-align:left;">We could not find that code in our system.</p>',
							'<p style="text-align:left;">Please try one of the following:</p>',
							'<ul style="text-align:left;">',
							'<li>Try another code</li>',
							'<li>Refer to your course syllabus</li>',
							'<li>Visit our online <a href="https://bvtpublishing.freshdesk.com" target="_blank">helpdesk</a></li>',
							'<li>Contact student support @ <a href="tel:18006467782" target="_blank">18006467782</a></li>',
							'</ul>'
						].join(" "),
					}).then(function(){
						$("input").val("");
					});
				}
			});
		});
		
		function doNeedSubscriptionModals(editionId)
		{
			Swal.fire({
				type: 'success',
				title: 'Your section code is valid!',
				html: '<p>We also need to verify your subscription. Have you purchased access to the BVT LabBook?</p>',
				confirmButtonText: 'Yes/Maybe',
				cancelButtonText: 'No',
				showCancelButton: true
				//footer: '* A Section Code will connect you to an online class in the BVT LabBook.'
			}).then(function(result){
				if(result.value){
					Swal.fire({
						type: 'info',
						text:'Please go back to the form and enter a product key, kit code or instant access code.',
						cancelButtonText: 'I do not have a code.',
						showCancelButton: true
					}).then(function(res){
						if(!res.value){
							window.location = '/register/purchase/'+editionId;
						} else {
							$("input").val("");
						}
					});
				} else {
					window.location = '/register/purchase/'+editionId;
				}
			});
		}
		
    });