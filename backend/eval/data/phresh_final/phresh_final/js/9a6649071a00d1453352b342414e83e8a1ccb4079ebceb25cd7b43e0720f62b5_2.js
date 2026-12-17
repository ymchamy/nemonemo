$(function () {
        $("#productsBar").click(function () {
            if ($("#plusProducts").attr("style").indexOf("none") >= 0) {
                $("#plusProducts").attr("style", "display:block");
                $("#minusProducts").attr("style", "display:none");
            }
            else {
                $("#plusProducts").attr("style", "display:none");
                $("#minusProducts").attr("style", "display:block");
            }
        });

        $("#helpCenterBar").click(function () {
            if ($("#plusHelp").attr("style").indexOf("none") >= 0) {
                $("#plusHelp").attr("style", "display:block");
                $("#minusHelp").attr("style", "display:none");
            }
            else {
                $("#plusHelp").attr("style", "display:none");
                $("#minusHelp").attr("style", "display:block");
            }
        });
    });