const wrapper = document.getElementById("rotating-wrapper");
  const inner = document.getElementById("rotating-inner");
  let index = 0;

  function getWordHeight() {
    let maxHeight = 0;
    inner.querySelectorAll('.rotating-word').forEach(word => {
      maxHeight = Math.max(maxHeight, word.offsetHeight);
    });
    return maxHeight;
  }

  function adjustWrapperHeight() {
    const wordHeight = getWordHeight();
    wrapper.style.height = wordHeight + "px";
  }

  function getWordCount() {
    // exclude cloned last word
    return inner.querySelectorAll('.rotating-word').length - 1;
  }

  function resetPosition() {
    index = 0;
    inner.style.transition = 'none';
    inner.style.transform = `translateY(0px)`;
  }

  function startRotation() {
    const wordHeight = getWordHeight();
    const wordCount = getWordCount();

    setInterval(() => {
      index++;
      inner.style.transition = 'transform 0.5s ease-in-out';
      inner.style.transform = `translateY(-${index * wordHeight}px)`;

      if (index === wordCount) {
        setTimeout(() => {
          resetPosition();
        }, 600);
      }
    }, 2000);
  }

  window.addEventListener("load", () => {
    adjustWrapperHeight();
    startRotation();
  });

  window.addEventListener("resize", () => {
    adjustWrapperHeight();
    resetPosition();
  });