function new_showTopLink() {
var ft = $('ft');
if(ft){
var scrolltop = $('comiis_rnav');
var viewPortHeight = parseInt(document.documentElement.clientHeight);
var scrollHeight = parseInt(document.body.getBoundingClientRect().top);
var basew = parseInt(ft.clientWidth);
var sw = scrolltop.clientWidth;
if (basew < 1500) {
var left = parseInt(fetchOffset(ft)['left']);
left = left < sw ? left * 2 - sw : left;
scrolltop.style.left = ( basew + left ) + 'px';
} else {
scrolltop.style.left = 'auto';
scrolltop.style.right = 0;
}
if (scrollHeight < -100) {
jQuery(".comiis_rtop").slideDown();
} else {
jQuery(".comiis_rtop").slideUp();
}
}
}
new_showTopLink();
var comiis_app_color_modes = !$('css_extstyle') ? 1 : 0;
function comiis_app_setcolor_mode() {
if (comiis_app_color_modes == 1) {
comiis_app_color_modes = 0;
$('comiis_add_css').className = 'comiis_light_on';
jQuery("#comiis_add_css .comiis_tip_text").text('Daytime');
extstyle('./template/discuz_theme_n7/image/comiis_hei');
} else {
comiis_app_color_modes = 1;
$('comiis_add_css').className = 'comiis_light';
jQuery("#comiis_add_css .comiis_tip_text").text('Night');
extstyle('');
}
}