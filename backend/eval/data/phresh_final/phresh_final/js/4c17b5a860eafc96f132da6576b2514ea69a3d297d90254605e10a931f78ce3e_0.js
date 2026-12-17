document.addEventListener('DOMContentLoaded', function() {
  const wordsWrapper = document.querySelector('.cd-words-wrapper');
  const words = wordsWrapper.querySelectorAll('b');
  let currentWordIndex = 0;
  
  // Initialize - show first word
  words[0].classList.add('is-visible');
  
  function rotateWords() {
    const currentWord = words[currentWordIndex];
    const nextWordIndex = (currentWordIndex + 1) % words.length;
    const nextWord = words[nextWordIndex];
    
    // Add leaving animation to current word
    currentWord.classList.add('is-leaving');
    
    setTimeout(() => {
      // Hide current word and show next word
      currentWord.classList.remove('is-visible', 'is-leaving');
      nextWord.classList.add('is-visible');
      currentWordIndex = nextWordIndex;
    }, 300); // Half of the transition duration
  }
  
  // Start the rotation
  setInterval(rotateWords, 2500);
});