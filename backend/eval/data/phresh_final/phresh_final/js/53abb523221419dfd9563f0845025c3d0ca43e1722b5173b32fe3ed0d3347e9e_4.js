document.addEventListener("DOMContentLoaded", () => {
  const stockSymbolImage = document.querySelector(".stock-symbol"); // Update with your class or ID
  const heroSection = document.querySelector("#hero-section"); // Update with your hero section ID
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        stockSymbolImage.style.opacity = "1"; // Show the image
      } else {
        stockSymbolImage.style.opacity = "0"; // Hide the image
      }
    });
  }, { threshold: 0.1 }); // Adjust threshold as needed
  
  observer.observe(heroSection);
});