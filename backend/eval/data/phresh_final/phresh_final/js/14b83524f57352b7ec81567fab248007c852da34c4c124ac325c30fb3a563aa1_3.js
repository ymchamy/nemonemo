var metaslider_16591 = function($) {$('#metaslider_16591').addClass('flexslider');
            $('#metaslider_16591').flexslider({ 
                slideshowSpeed:3000,
                animation:"fade",
                controlNav:false,
                directionNav:true,
                pauseOnHover:true,
                direction:"horizontal",
                reverse:false,
                animationSpeed:600,
                prevText:"Previous",
                nextText:"Next",
                fadeFirstSlide:true,
                slideshow:true
            });
            $(document).trigger('metaslider/initialized', '#metaslider_16591');
        };
        var timer_metaslider_16591 = function() {
            var slider = !window.jQuery ? window.setTimeout(timer_metaslider_16591, 100) : !jQuery.isReady ? window.setTimeout(timer_metaslider_16591, 1) : metaslider_16591(window.jQuery);
        };
        timer_metaslider_16591();