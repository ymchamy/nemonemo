// Making the minicart toggle open like the mobile navbar does
    function toggleMenu(e) {
        e.preventDefault();
        e.stopPropagation();
        var minicart = document.getElementById('minicartContainer');
        var minicartWrapper = document.querySelector('#minicartContainer .block-minicart');

        if (!minicart.classList.contains('active')) {
            minicart.classList.add('active');
            minicartWrapper.hidden = false;

            setTimeout(function() {
                if (!minicart.classList.contains('active')) {
                    minicart.classList.add('active');
                }
            }, 1);
        } else {
            minicart.classList.remove('active');

            setTimeout(function() {
                if (minicart.classList.contains('active')) {
                    minicart.classList.remove('active');
                }
            }, 1);
            setTimeout(function() {
                minicartWrapper.hidden = true;
            }, 200);
        }
    }

    function closeMiniCart() {
        var minicart = document.querySelector('[data-block="minicart"]');
        var minicartWrapper = document.querySelector('#minicartContainer .block-minicart');

        minicart.classList.remove('active');
        setTimeout(function() {
            minicart.classList.remove('active')
        }, 1);
        setTimeout(function() {
            minicartWrapper.hidden = true;
        }, 200);
    }