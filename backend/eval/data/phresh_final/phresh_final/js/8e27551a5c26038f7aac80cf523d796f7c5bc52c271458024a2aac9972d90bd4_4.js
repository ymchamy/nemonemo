function main() {
        let href = window.location.href
        if (href.indexOf("irasutoya.com/2021/01/") !== -1 || href.indexOf("irasutoya.com/2024/01/") !== -1 || href.indexOf("blog-post") == -1) {
            // Don't activate buttons for onepiece and tekken collab blog posts.
            return;
        }

        const separators = document.querySelectorAll('.entry .separator');
        const mainImages = [];
        const params = ["canva-media-id=", "utm_medium=partner", "utm_source=irasutoya", "utm_campaign=retouch_in_canva_edit_image", "external-id=8493547"];
        // Blogger doesn't allow 38 in URLs.
        const ampersand = String.fromCharCode(38);
        let paramStr = ampersand + params.join(ampersand)
        separators.forEach(separator => {
            const images = separator.querySelectorAll('a > img');
            images.forEach(img => mainImages.push(img));
        });

        let element = document.getElementsByClassName('single-canva-button')[0];
        element.style.display = 'block';
        let canvaLink = element.getElementsByTagName('a')[0];
        canvaLink.href = canvaLink.href.replace('{{YOUR_IMAGE_URL}}', mainImages[0].src);

        if (Math.min(window.innerWidth, 1200) === window.innerWidth) {
            // Don't activate small buttons for mobile users.
            // We use the math min function because google blogger cannot parse less than char in editor (wow)
            return;
        }
    
        
        if (mainImages.length > 1) {
            let element = document.getElementsByClassName('small-canva-button')[0];
            mainImages.forEach(img => {
                let newButton = element.cloneNode(true);
                newButton.style.display = 'block';
                newButton.onclick = function(event) {
                    event.preventDefault();
                    window.open(`https://canva.com/content-partner?image-url=https://pixabay.com/content-partner/${img.src}${paramStr}`);
                };
                img.insertAdjacentElement('afterend', newButton);
                img.parentNode.style.position = 'relative';
                img.parentNode.setAttribute('onmouseover', "this.querySelector('div').style.opacity=1");
                img.parentNode.setAttribute('onmouseout', "this.querySelector('div').style.opacity=0");
            })
        }
        
    }

    main();