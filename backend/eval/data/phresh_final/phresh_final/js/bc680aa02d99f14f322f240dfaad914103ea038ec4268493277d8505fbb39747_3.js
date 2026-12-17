$(".region_select").change(function ( event ) {
    window.location.href = "https://www.officeholidays.com/countries/usa"+$(this).val()+"/2025";
});
$(".year").change(function ( event ) {
    window.location.href = "https://www.officeholidays.com/countries/usa"+$(this).val();
});