window.ngpFormData = {
      FirstName: {
        label: 'First Name*',
        placeholder: 'e.g. Cory',
      },
      LastName: {
        label: 'Last Name',
        placeholder: 'Smith',
      },
      PostalCode: {
        label: 'Zip Code*',
        placeholder: 'Enter 5 digit zip code',
      },
      EmailAddress: {
        label: 'Email*',
        placeholder: 'example@website.com',
      },
      MobilePhone: {
        label: 'Cell Phone',
        placeholder: '(555) 555-5555',
      },
    };
    !function(n,e){"object"==typeof exports&&"undefined"!=typeof module?e():"function"==typeof define&&define.amd?define("bundleActionnetworkLabels",e):e()}(0,function(){"use strict";window.nvtag_callbacks=window.nvtag_callbacks||{};var n=window,e=n.ngpFormData,t=window,o=t.nvtag_callbacks;o.alterFormDefinition=o.alterFormDefinition||[],o.postRender=o.postRender||[];var i=function(n){return n.form_definition.form_elements.forEach(function(t,o){var i=n.form_definition.form_elements[o];"ContactInformation"===i.name&&i.children.forEach(function(n,t){if(e[n.name]){var o=e[n.name].label;o&&(n.title=o)}})}),n};o.alterFormDefinition.push(i);var a=function(){$("body").find(".at-form").each(function(n,t){$(t).find("input").each(function(n,t){var o=$(t),i=o.attr("name");if(e[i]){var a=e[i].placeholder;a&&o.attr("placeholder",a)}})})};o.postRender.push(a)});
//# sourceMappingURL=bundle-ngp-labels.min.js.map