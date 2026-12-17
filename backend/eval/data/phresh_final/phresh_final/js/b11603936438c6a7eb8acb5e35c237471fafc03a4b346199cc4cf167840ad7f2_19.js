document.addEventListener('click', function(event) {
    const searchWrapper = document.getElementById('QuickSearch');
    const searchInput = searchWrapper.querySelector('input[data-search-input]');
    const resultsWrapper = searchWrapper.querySelector('[data-results-wrapper]');

    if (!searchWrapper.contains(event.target)) {
      searchInput.value = '';

      if (resultsWrapper) {
        resultsWrapper.innerHTML = '';
      }
    }
  });