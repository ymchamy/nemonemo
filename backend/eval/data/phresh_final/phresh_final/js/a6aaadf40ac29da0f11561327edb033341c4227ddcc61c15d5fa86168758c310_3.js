document.addEventListener('DOMContentLoaded', function() {
        setTimeout(function () {
            TweenMax.to('#preloader', 0.5, { opacity: 0, onComplete: function() { document.getElementById('preloader').style.display = 'none'; } });
        }, 500);
    });