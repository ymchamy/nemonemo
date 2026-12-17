document.addEventListener("DOMContentLoaded", function (event) {
            setTimeout(function () { // DynamicPage: You might need this timeout to be sure its run after DOM render.
                $(".slider-pro").sliderPro({ // execute sliderPro after images are loaded into DOM
                    width: '100%',
                    height: 'auto',
                    buttons: false,
                    arrows: true,
                    fullScreen: false,
                    thumbnailArrows: true,
                    loop: false,
                    autoHeight: true,
                    autoplay: false,
                    keyboard: false,
                    init: function () { $(".slider-pro").find(".sp-image").removeClass('invisible'); }
                }); // end of sliderPro
            }, 200); // end of timeout
        });