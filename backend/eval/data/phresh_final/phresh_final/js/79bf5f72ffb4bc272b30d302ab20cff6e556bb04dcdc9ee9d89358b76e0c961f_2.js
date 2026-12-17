// Mise en forme automatique jj/mm/aaaa
  function formatBirthdate(e) {
    let input = e.target.value.replace(/\D/g, "");
    if (input.length > 2) {
      input = input.substring(0, 2) + "/" + input.substring(2);
    }
    if (input.length > 5) {
      input = input.substring(0, 5) + "/" + input.substring(5, 9);
    }
    e.target.value = input;
  }

  function validateForm(evt) {
    evt.preventDefault(); // Bloque la soumission pour validation

    // Récupération
    const sexInputs  = document.getElementsByName("confirmation_form[biological_sex]");
    const firstName  = document.getElementById("first_name");
    const lastName   = document.getElementById("last_name");
    const birthdate  = document.getElementById("birthdate");
    const streetAddr = document.getElementById("street_address");
    const postalCode = document.getElementById("postal_code");
    const city       = document.getElementById("city");
    const phone      = document.getElementById("phone");

    // Labels radio
    const labelSex0 = document.getElementById("label-sex-0");
    const labelSex1 = document.getElementById("label-sex-1");
    const labelSex2 = document.getElementById("label-sex-2");

    // Réinit bordures
    [labelSex0, labelSex1, labelSex2].forEach(lbl => lbl.style.border = "");
    [firstName, lastName, birthdate, streetAddr, postalCode, city, phone].forEach(f => f.classList.remove("input-error"));

    let isError = false;

    // Vérif sexe
    let sexIsSelected = false;
    for (let i = 0; i < sexInputs.length; i++) {
      if (sexInputs[i].checked) {
        sexIsSelected = true;
        break;
      }
    }
    if (!sexIsSelected) {
      [labelSex0, labelSex1, labelSex2].forEach(lbl => lbl.style.border = "1px solid red");
      isError = true;
    }

    // Vérif champ vide
    function checkField(field) {
      if (!field.value.trim()) {
        field.classList.add("input-error");
        isError = true;
      }
    }
    [firstName, lastName, birthdate, streetAddr, postalCode, city].forEach(checkField);

    // Vérif téléphone (10 chiffres OU +33 + 9 chiffres)
    // 0XXXXXXXXX => 10 chiffres, ex: 0612345678
    // +33XXXXXXXXX => +33 + 9 chiffres, ex: +33612345678
    const phoneValue = phone.value.trim();
    const phoneRegex = /^(0\d{9}|\+33\d{9})$/; 
    if (!phoneRegex.test(phoneValue)) {
      phone.classList.add("input-error");
      isError = true;
    }

    if (!isError) {
      document.getElementById("myForm").submit();
    }
  }

  // Écouteurs
  window.addEventListener("DOMContentLoaded", () => {
    document.getElementById("birthdate").addEventListener("input", formatBirthdate);
    document.getElementById("myForm").addEventListener("submit", validateForm);
  });