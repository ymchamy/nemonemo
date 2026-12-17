window.SimpleBundles = {
    productVariants: {},
    settings: {
      selectPlaceholder: 'Please select an option',
      showPriceVariance: true,
      rankOptionsByPriceDiff: true
    },
    currencyFormatter: new Intl.NumberFormat(window.Shopify.locale, {
      style: 'currency',
      currency: "USD",
      roundingMode: "halfCeil",
    })
  };