document.addEventListener('DOMContentLoaded', () => {
            document.dispatchEvent(new CustomEvent('sezerium:js:unload', {
                detail: {collectionEl: null, collectionName: ''},
                bubbles: true,
                cancelable: false,
                composed: false
            }));
        });