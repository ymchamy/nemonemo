const toggler = document.getElementById("menu-toggler");
    const subMen = document.querySelector(".submenu-container");

    toggler.addEventListener("click", function() {
        toggler.classList.toggle("open");

        var a = [];
        jQuery(".submenu-container").each(function(index) {
            a[index] = jQuery(this);
            a[index].removeClass('open');
        });
        var a = [];
        jQuery(".link-wrapper-x a").each(function(index) {
            a[index] = jQuery(this);
            a[index].removeClass('arrow-rotater');
        });
    });

    window.onclick = e => {
        if (e.target = 'link-wrapper-x') {
            if ( e.target.nextElementSibling.classList.contains('submenu-container') ) {
                e.target.nextElementSibling ? e.target.nextElementSibling.classList.toggle("open") : null;
            }

            if ( e.target.firstElementChild ) {

                e.target.firstElementChild.classList.toggle("arrow-rotater");
            }
        }
    }

    const searchBar = document.querySelector(".search-toggle");
    const btn = document.querySelector(".search-toggler");
    btn.onclick = function () {
        if ( btn.classList.contains('search-toggler-exit')) {
            btn.classList.toggle("search-toggler-exit");
            btn.textContent = "⚲";
        } else {
            btn.classList.toggle("search-toggler-exit");
            btn.textContent = "X";

        }

        if (searchBar.style.display !== "block") {
            searchBar.style.display = "block";
        } else {
            searchBar.style.display = "none";
        }
    };