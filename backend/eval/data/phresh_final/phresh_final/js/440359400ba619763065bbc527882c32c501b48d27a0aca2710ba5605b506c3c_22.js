window.Shopify.loadFeatures(
    [
      {
        name: 'consent-tracking-api',
        version: '0.1',
      },
    ],
    error => {
      if (error) {
        // Rescue error
      }

      document.addEventListener("visitorConsentCollected", (event) => {
        // Do nothing
      });
    },
  );