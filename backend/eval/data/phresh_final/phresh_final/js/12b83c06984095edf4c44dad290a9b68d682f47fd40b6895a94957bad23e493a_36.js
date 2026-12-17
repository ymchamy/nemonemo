function findAStore() {
        const findStoreWrapper = document.getElementById('find-store-global');
        const findGlobalField = document.getElementById('find-global-field');
        if (findStoreWrapper.hidden) {
            findStoreWrapper.hidden = false;
            setTimeout(() => {
                findStoreWrapper.classList.add('triggered');
                findGlobalField.focus();
            }, 1);
        } else {
            findStoreWrapper.classList.remove('triggered');
            setTimeout(() => {
                findStoreWrapper.hidden = true;
            }, 200);
        }
    }