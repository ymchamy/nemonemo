window.theme = {
      info: {
        name: 'Canopy',
        version: '6.3.1'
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
        cartClear: '/cart/clear',
        predictiveSearch: '/search/suggest'
      },
      settings: {
        moneyWithCurrencyFormat: "${{amount}} USD",
        pSearchLimit: 10,
        pSearchLimitScope: 'each',
        pSearchIncludeSkus: true,
        pSearchIncludeTags: true,
        sliderItemsPerNav: 'slide',
        
        vibrateOnATC: false,
        compareToggle: true,
        compareShowEmptyMetafields: true,
        blendProductImages: false,
        externalLinksNewTab: true,
        afterAtc: "drawer_desktop",
        cartType: "drawer-always",
        dockCartDrawer: false
      },
      strings: {
        addCartNote: 'Add order note',
        editCartNote: 'Edit order note',
        cartError: 'There was an error while updating your cart. Please try again.',
        cartQtyError: 'You can only add [quantity] of this item to your cart.',
        confirmEmptyCart: 'Are you sure you want to empty your cart?',
        cartTermsConfirmation: 'You must agree to the terms and conditions before continuing.',
        imageAvailable: 'Image [index] is now available in gallery view',
        veryLowStock: 'Very low stock',
        lowStock: 'Low stock',
        inStock: 'In stock',
        noStock: 'Sold out',
        noVariant: 'Unavailable',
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
        quickNav: {
          button_standard: 'Search',
          show_products_none: 'No products :(',
          button_one: 'Show [quantity] product',
          button_other: 'Show [quantity] products',
        },
      },
      scripts: {
        cartItems: '//www.shipwreckbeads.com/cdn/shop/t/15/assets/cart-items.js?v=90966404011074112001736439885',
        countryProvinceSelector: '//www.shipwreckbeads.com/cdn/shop/t/15/assets/country-province-selector.js?v=24158546944577672431736439885',
        shippingCalculator: '//www.shipwreckbeads.com/cdn/shop/t/15/assets/shipping-calculator.js?v=31725526838375758301736439885'
      }
    };

    // Save product ID to localStorage, for use in the 'Recently viewed products' section.