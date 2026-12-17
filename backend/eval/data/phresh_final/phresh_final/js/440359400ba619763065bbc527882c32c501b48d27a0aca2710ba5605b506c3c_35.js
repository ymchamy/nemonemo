document.addEventListener('DOMContentLoaded', function() {
    const rollbackAppEmbedContainer = document.getElementById('rollback-app-embed-container');
    if (rollbackAppEmbedContainer) {
      const updateTimestamp = new Date("2025-09-03T04:16:53Z");
      const currentTime = new Date();
      const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000;
      if (currentTime - updateTimestamp < sevenDaysInMs) {
        rollbackAppEmbedContainer.style.display = 'block';
      }
    }
  });