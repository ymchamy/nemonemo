$('.lazyload').lazyload({
  load: function(element) {},
  trigger: "appear"
});

    function daysToText(numberOfDays) {
    if (numberOfDays == 0) {
        return "is today!";
    } else if (numberOfDays == 1) {
        return "is tomorrow";
    } else if (numberOfDays > 1) {
        return "is in " + numberOfDays + " days";
    } else if (numberOfDays == -1) {
        return "was yesterday";
    } else {
        return numberOfDays + "was days ago";
    }
}
function createDurations() {
    $(".date-duration").each(function(index) {
        targetDateTime = new Date($(this).data("eventdate") + "T00:00:00");
        localDateTime = new Date();
        oneDay = 86400000;
        days = Math.ceil((targetDateTime - localDateTime) / oneDay);
        $(this).html(daysToText(days));
    });
}
createDurations();