/** http://stackoverflow.com/a/15120409/477958 **/

$( "#featured-tab" ).click(function() {
$(".link_add").attr("href", "latest-news");
});
$( "#latest-tab" ).click(function() {
$(".link_add").attr("href", "outbreaks");
});