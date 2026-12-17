function showForm() {
        var searchForm = document.getElementById('search_mini_form');
        var searchWrapper = document.getElementById('search_wrapper');
        var searchField = document.getElementById('search');
        if (searchForm) {
            searchForm.classList.remove('hide');
            setTimeout(() => {
                searchWrapper.classList.add('triggered');
                searchField.focus();
            }, 50);
            setTimeout(() => {
                searchWrapper.classList.add('open');
            }, 150);
        }
    }

    function mobileLocationModal()
    {
        if (document.getElementById('setLocationToggler')) {
            document.getElementById('setLocationToggler').click();
        }
    }