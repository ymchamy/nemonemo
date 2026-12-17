function openCity(evt, cityName) {
    var i, tabcontent, tablinks, maptabcontent;
    tabcontent = document.getElementsByClassName("tabcontent");
    for (i = 0; i < tabcontent.length; i++) {
        tabcontent[i].style.display = "none";
    }
    tablinks = document.getElementsByClassName("tablinks");
    maptabcontent = document.getElementsByClassName("maptabcontent");
    for (i = 0; i < tablinks.length; i++) {
        tablinks[i].className = tablinks[i].className.replace(" active", "");
        maptabcontent[i].className = maptabcontent[i].className.replace(" in active show", "");
    }
    document.getElementById(cityName).style.display = "block";
    evt.currentTarget.className += " active";
    document.getElementById(cityName).className += " in active show";
}
// document.getElementById("defaultOpen").click();