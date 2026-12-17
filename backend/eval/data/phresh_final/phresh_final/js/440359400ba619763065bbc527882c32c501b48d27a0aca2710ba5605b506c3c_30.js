window.theme = {
      info: {
        name: 'Enterprise',
        version: '2.0.0'
      },
      mediaQueries: {
        sm: '(min-width: 600px)',
        md: '(min-width: 769px)',
        lg: '(min-width: 1024px)',
        xl: '(min-width: 1280px)',
        xxl: '(min-width: 1536px)',
        portrait: '(orientation: portrait)'
      },
      device: {
        hasTouch: window.matchMedia('(any-pointer: coarse)').matches,
        hasHover: window.matchMedia('(hover: hover)').matches
      },
      routes: {
        cart: '/cart',
        cartAdd: '/cart/add',
        cartChange: '/cart/change',
        cartUpdate: '/cart/update',
        predictiveSearch: '/search/suggest'
      },
      settings: {
        moneyWithCurrencyFormat: "${{amount}} USD",
        pSearchLimit: 10,
        pSearchLimitScope: 'each',
        pSearchIncludeSkus: false,
        pSearchIncludeTags: true,
        sliderItemsPerNav: 'slide',
        
        vibrateOnATC: true,
        compareToggle: "toggle_on",
        compareShowEmptyMetafields: false,
        blendProductImages: true,
        externalLinksNewTab: true,
        afterAtc: "drawer",
        cartType: "drawer"
      },
      strings: {
        addCartNote: 'Add order note',
        editCartNote: 'Edit order note',
        cartError: 'There was an error while updating your cart. Please try again.',
        cartQtyError: 'You can only add [quantity] of this item to your cart.',
        cartTermsConfirmation: 'You must agree to the terms and conditions before continuing.',
        imageAvailable: 'Image [index] is now available in gallery view',
        veryLowStock: 'Very low stock',
        lowStock: 'Low stock',
        inStock: 'In stock',
        noStock: 'Sold out',
        noVariant: 'Unavailable',
        noSelectedVariant: 'Make a selection',
        onlyXLeft: '[quantity] in stock',
        awaitingSale: 'This product is not for sale yet.',
        shippingCalculator: {
          singleRate: 'There is one shipping rate for this destination:',
          multipleRates: 'There are multiple shipping rates for this destination:',
          noRates: 'We do not ship to this destination.'
        },
        viewDetails: 'View details',
        compare: {
          limit: 'You can only add a maximum of [quantity] products to compare.',
          more: 'Select another product to compare.',
          empty: 'Select at least two products to compare.',
          continue: 'Close to continue.'
        },
        discountCopyFail: 'Could not copy code to clipboard. Your browser may not support this.',
        articleReadTime: '[x] minute read',
        quickNav: {
          button_standard: 'Search',
          show_products_none: 'No products :(',
          button_one: 'Show [quantity] product',
          button_other: 'Show [quantity] products',
        },
        regularPrice: 'Regular price',
        salePrice: 'Sale price'
      },
      scripts: {
        cartItems: '//bagboy.com/cdn/shop/t/88/assets/cart-items.js?v=147789704663411676881756148840',
        countryProvinceSelector: '//bagboy.com/cdn/shop/t/88/assets/country-province-selector.js?v=24158546944577672431756148840',
        shippingCalculator: '//bagboy.com/cdn/shop/t/88/assets/shipping-calculator.js?v=31725526838375758301756148841'
      }
    };

    // Save product ID to localStorage, for use in the 'Recently viewed products' section.