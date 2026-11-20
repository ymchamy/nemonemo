'use strict';
(() => {
  const button = document.getElementById('refresh');
  const refresh = async () => {
    const response = await fetch(button.dataset.path, {cache:'no-store'});
    document.getElementById('records').textContent = JSON.stringify(await response.json(), null, 2);
  };
  button.addEventListener('click', refresh);
  refresh();
})();
