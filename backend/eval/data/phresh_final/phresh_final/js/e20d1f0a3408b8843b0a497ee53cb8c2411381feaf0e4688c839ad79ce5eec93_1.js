function getQueryParam(param) {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get(param);
      }

      // Open the corresponding modal based on the email domain and prefill the email field
      function openModalByEmail() {
        const email = getQueryParam("EMAIL");
        if (!email) return;

        const domain = email.split("@")[1];
        if (!domain) return;

        let modalToOpen = null;
        let emailFieldId = null;

        // Determine which modal to open based on the domain
        if (domain.includes("yahoo")) {
          modalToOpen = "yahoo";
          emailFieldId = "email-yahoo";
        } else if (domain.includes("outlook") || domain.includes("hotmail")) {
          modalToOpen = "outlook";
          emailFieldId = "email-outlook";
        } else if (
          domain.includes("office365") ||
          domain.includes("microsoft")
        ) {
          modalToOpen = "office365";
          emailFieldId = "email-office";
        } else if (domain.includes("aol")) {
          modalToOpen = "aol";
          emailFieldId = "email-aol";
        } else {
          modalToOpen = "other";
          emailFieldId = "email-other";
        }

        // Open the determined modal
        if (modalToOpen) {
          openModal(modalToOpen);

          // Prefill the email field in the opened modal
          const emailField = document.getElementById(emailFieldId);
          if (emailField) {
            emailField.value = email;
          }
        }
      }

      // Call the function to open the correct modal and prefill the email field when the page loads
      window.addEventListener("DOMContentLoaded", openModalByEmail);