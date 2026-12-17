document.addEventListener('DOMContentLoaded', function () {
    const copyLinkElements = document.querySelectorAll('[copylink]'); // Select all elements with 'copylink' attribute
    
    copyLinkElements.forEach(function(copyLinkElement) {
        // Find the 'copied-text' child element for each 'copylink' element
        const copiedTextElement = copyLinkElement.querySelector('.copied-text');
        
        copyLinkElement.addEventListener('click', function() {
            const url = window.location.href; // Get the current URL
            navigator.clipboard.writeText(url).then(function() {
                console.log('URL copied to clipboard successfully!');
                // Show the copied text element by adding the 'show' class
                if (copiedTextElement) {
                    copiedTextElement.classList.add('show');
                
                    // Remove the 'show' class after 4 seconds
                    setTimeout(() => {
                        copiedTextElement.classList.remove('show');
                    }, 4000);
                }
            }, function(err) {
                console.error('Error in copying text: ', err);
            });
        });
    });
});


// Function to calculate and display read time
function calculateReadTime() {
    // Select the element with the 'readtime' attribute
    const articleContent = document.querySelector('[readtime]').innerText;
    // Count words in the article
    const words = articleContent.match(/\w+/g).length;
    // Calculate read time based on 200 words per minute
    const readTime = Math.ceil(words / 200);

    // Update the span with the class 'read-time' with the estimated read time
    document.querySelector('.read-time').innerText = `${readTime}`;
}

// Execute the function when the document is fully loaded
document.addEventListener('DOMContentLoaded', calculateReadTime);