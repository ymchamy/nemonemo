var STATIC_ERROR_IMAGE_URL = "/static/images/error/missingno.jpg";
        $(function () {
            $('textarea').keyup(function() {
                var newWidth = $(this).val().length * 11 > 450 ? $(this).val().length * 11 : 450,
                    numLines = ($(this).val().match(/\n/g) || []).length;
                $(this).css('width', newWidth);
                $(this).css('height', 57 + numLines * 36);
            }).focusout(function () {
                $(this)[0].scrollLeft = 0;
            });
        });