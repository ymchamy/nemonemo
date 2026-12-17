// Function to apply edits to buttons
    function applyButtonEdits() {
        var radioButtons = document.querySelectorAll("div.custom-control.custom-radio.store-select-container");
        var styles = `height: 37px; background-color: #345EA9!important; cursor: pointer; border-color: #dfdfdf; border-radius: 8px; padding: 5px 10px; color: white;`;
        radioButtons.forEach((radioButton) => {
            var button = radioButton.firstElementChild;
            var originalClass = button.getAttribute("class");
            var originalDataBind = button.getAttribute("data-bind");
            var originalDataCode = button.getAttribute("data-code");
            var newHTML = `<div class="custom-radio" style="position: absolute; right: 0; top: 50%;"><button class="hg-sl__store__select CRO456" style="` + styles + `" data-bind="` + originalDataBind + `" data-code="` + originalDataCode + `" onmouseover="this.style.backgroundColor='#fff'; this.style.color='black';" onmouseout="this.style.backgroundColor='#345EA9'; this.style.color='white';">Select Store</button></div>`;
            radioButton.insertAdjacentHTML("afterend", newHTML);
            radioButton.remove();
        });
    }

    // Function to wait for an element
    function waitForElement(id, callback, timeout = 10000, fallback = null) {
        let maxCount = timeout;
        const checkExist = setInterval(() => {
            maxCount -= 10;
            const element = document.querySelector(id);
            if (element != null) {
                console.log("Element exists:", element);
                clearInterval(checkExist);
                callback(element);
            } else if (maxCount <= 0) {
                console.log("Timeout reached. Element not found.");
                clearInterval(checkExist);
                if (fallback != null) fallback();
            }
        }, 10);
    }

    // Function to observe changes to #mw-all-stores
    function observeChanges() {
        const targetNode = document.getElementById('mw-all-stores');
        const config = { attributes: true, childList: true, subtree: true };

        const callback = function(mutationsList, observer) {
            for(const mutation of mutationsList) {
                if (mutation.type === 'childList') {
                    // If child nodes have been added or removed, reapply button edits
                    applyButtonEdits();
                }
            }
        };

        const observer = new MutationObserver(callback);
        observer.observe(targetNode, config);
    }

    // Wait for #mw-all-stores to exist, then apply button edits and start observing changes
    waitForElement("#mw-all-stores", (element) => {
        applyButtonEdits();
        observeChanges();
    });