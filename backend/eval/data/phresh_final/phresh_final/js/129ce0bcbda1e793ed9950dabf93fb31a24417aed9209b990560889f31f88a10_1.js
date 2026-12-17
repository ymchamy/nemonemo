javascript: history.go(1);

        // Internet Explorer 6-11
        var isIE = /*@cc_on!@*/false || !!document.documentMode;

        $(document).ready(function () {
            if (isIE) {
                $("a[href*='#MainSection']").click(function (e) {
                    e.preventDefault()
                    $("#MainSection").attr("tabindex","-1").focus()
                });
            }

        });