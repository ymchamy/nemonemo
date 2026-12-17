var beg_year = 2019; // Year site went live
 var this_year = new Date(); // Get current date
 var developed_by = ' | All Rights Reserved | Site by <a href="https://roundtreeagency.com">Roundtree Agency</a>'; // Developer info
 this_year = this_year.getFullYear();
 if(this_year > beg_year) {
 var year = beg_year + ' - ' + this_year;
 } else {
 var year = this_year;
 }
 var domain = window.location.hostname;
 jQuery(function($){
 $('#footer-info').html('&copy; ' + year + developed_by );
 });