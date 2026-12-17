document.addEventListener("DOMContentLoaded", function() {
    let headerElement = document.querySelector("h1 #shopify-section-collection-header");
    if (headerElement) {
      let parentH1 = headerElement.closest("h1");
      if (parentH1) {
        let newHeading = document.createElement("h2");
        newHeading.innerHTML = parentH1.innerHTML;
        newHeading.className = parentH1.className;
        parentH1.replaceWith(newHeading);
      }
    }
  });