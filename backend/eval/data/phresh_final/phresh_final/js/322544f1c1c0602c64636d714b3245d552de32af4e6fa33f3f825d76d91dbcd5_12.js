if(document.querySelector('.pta-sus-messages[data-clear-url]')) {
	            window.history.replaceState({}, '', window.location.pathname);
	        }
	        
	        document.addEventListener('DOMContentLoaded', function() {
			    var clearLinks = document.querySelectorAll('.clear-signup-link');
			    clearLinks.forEach(function(link) {
			        link.addEventListener('click', function(e) {
			            e.preventDefault();
			            if(confirm('Are you sure you want to clear this signup?')) {
			                window.location.href = this.href;
			            }
			        });
			    });
			});