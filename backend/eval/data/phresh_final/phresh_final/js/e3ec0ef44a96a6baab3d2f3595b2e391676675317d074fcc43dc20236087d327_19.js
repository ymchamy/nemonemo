document.addEventListener('DOMContentLoaded', function() {
    var chatbotTrigger = document.querySelector('.chatbot-trigger'); // The trigger for the chatbot
    var chatbotContainer = document.getElementById('_chatbot'); // The chatbot container

    // Show or hide the chatbot container
    function toggleChatbot() {
        if (chatbotContainer.style.display === 'none' || !chatbotContainer.style.display) {
            chatbotContainer.style.display = 'block'; // Show the chatbot
        } else {
            chatbotContainer.style.display = 'none'; // Hide the chatbot
        }
    }

    // Close the chatbot container when clicking anywhere outside of it
    document.addEventListener('click', function(event) {
        if (!chatbotContainer.contains(event.target) && event.target !== chatbotTrigger) {
            chatbotContainer.style.display = 'none'; // Hide the chatbot
        }
    });

    // Toggle chatbot visibility when clicking the chatbot trigger
    chatbotTrigger.addEventListener('click', function(event) {
        event.stopPropagation(); // Prevent the click event from bubbling up to the document
        toggleChatbot(); // Toggle chatbot visibility
        
        // Scroll to the chatbot container
        var element = document.getElementById('_chatbot'); 
        if (element) {
            element.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});