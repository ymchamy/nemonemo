document.addEventListener("DOMContentLoaded", function() {
        // Get all QR code elements dynamically by class or attribute
        const qrCodeElements = document.querySelectorAll('[id^="qrcode-"]');
        
        qrCodeElements.forEach(function(qrElement) {
            const qrId = qrElement.id.replace("qrcode-", "");
            const qrUrl = document.querySelector('.urls-' + qrId).value;
            
            new QRCode(qrElement, {
                text: qrUrl,
                width: 150,
                height: 150,
                colorDark: "#000000",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.H
            });

            console.log("Generated QR code for ID:", qrId, "URL:", qrUrl); 
        });
    });
    
    
    // 
    
     function validateForm(event) {
        event.preventDefault();

        const recaptchaResponse = grecaptcha.getResponse();
        if (recaptchaResponse.length === 0) {
            alert("Please complete the reCAPTCHA.");
            return false;
        }

        const formWrapper = event.target.closest("div");
        formWrapper.style.display = "none";

        document.querySelector(".post_mail").style.display = "block";

        return false;
    }

    document.addEventListener("DOMContentLoaded", function () {
        // const form = document.querySelector("form");
        const form = document.getElementById("sharePostForm");
        form.addEventListener("submit", validateForm);
    });
    
    //