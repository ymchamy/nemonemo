document.addEventListener('DOMContentLoaded', function() {
        const downloadButton = document.querySelector('#download-button');
        const popup = document.querySelector('#download-popup');
        const closePopup = document.querySelector('#close-popup');

        if (downloadButton) {
            downloadButton.addEventListener('click', function(e) {
                e.preventDefault();
                popup.style.display = 'flex';
            });
        }

        if (closePopup) {
            closePopup.addEventListener('click', function() {
                popup.style.display = 'none';
            });
        }

        window.addEventListener('click', function(e) {
            if (e.target == popup) {
                popup.style.display = 'none';
            }
        });

        // Thiết lập giá trị cho trường ẩn 'requested-url'
        const requestedUrlField = document.querySelector('#requested-url');
        if(requestedUrlField){
            requestedUrlField.value = window.location.href;
        }
    });