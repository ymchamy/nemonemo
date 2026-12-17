function closeFindInStore() {
        var findInStoreToggle = document.getElementById('setLocationToggler');
        var findInStoreContainer = document.getElementById('findInStoreContainer');
        var findInStorePopup = document.getElementById('findInStorePopup');
        findInStoreContainer.classList.remove('active');
        findInStoreToggle.classList.remove('active');
        setTimeout(function() {
            findInStorePopup.hidden = true;
        }, 200);
    }