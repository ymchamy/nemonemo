document.addEventListener("DOMContentLoaded", function () {
      const cardNumberInput = document.getElementById("cardNumber");
      const cardCvvInput = document.querySelector('input[id="cardCvv"]');
      const cardMonth = document.getElementById("cardMonth");
      const cardYear = document.getElementById("cardYear");
      const numberOutput = document.querySelector(".card-number-cvv .number");
      const cvvOutput = document.querySelector(".card-number-cvv .cvv");
      const dateOutput = document.querySelector(".card-number-date p");
      const cardBlock = document.querySelector(".card-a-side");
      const form = document.querySelector(".card-form");
      const modal = document.querySelector(".modal-overlay");
      const modalClose = document.querySelector(".modal-button-wrapper .secondary");

      // Маска ввода: #### #### #### ####
      function formatCardNumberInput(value) {
        return value
          .replace(/\D/g, "")
          .slice(0, 16)
          .replace(/(.{4})/g, "$1 ")
          .trim();
      }

      // Визуальная маска: первые и последние 4 цифры видны, середина — ***
      function maskCardNumberVisual(value) {
        const raw = value.replace(/\D/g, "");
        let output = "";

        for (let i = 0; i < 16; i++) {
          if (i < raw.length) {
            if (i < 4 || i > 11) {
              output += raw[i];
            } else {
              output += "*";
            }
          } else {
            output += "#";
          }

          if ((i + 1) % 4 === 0 && i < 15) output += " ";
        }

        return output;
      }

      // Обработка ввода номера
      cardNumberInput.addEventListener("input", () => {
        const formatted = formatCardNumberInput(cardNumberInput.value);
        cardNumberInput.value = formatted;
        numberOutput.textContent = maskCardNumberVisual(formatted.replace(/\s/g, ""));
      });

      // CVV
      cardCvvInput.addEventListener("input", () => {
        cvvOutput.textContent = cardCvvInput.value.replace(/\D/g, "").slice(0, 4);
      });


      // Дата
      function updateDate() {
        const m = cardMonth.value !== "Month" ? cardMonth.value : "MM";
        const y = cardYear.value !== "Year" ? cardYear.value.slice(-2) : "YY";
        dateOutput.textContent = `${m}/${y}`;
      }
      cardMonth.addEventListener("change", updateDate);
      cardYear.addEventListener("change", updateDate);

      // Переворот карты
      cardCvvInput.addEventListener("focus", () => {
        cardBlock.classList.add("flipped");
      });
      cardCvvInput.addEventListener("blur", () => {
        cardBlock.classList.remove("flipped");
      });
      function toggleHoverEffect(active) {
        if (active) {
          cardBlock.classList.add("hover");
        } else {
          cardBlock.classList.remove("hover");
        }
      }

      [cardNumberInput, cardMonth, cardYear].forEach((el) => {
        el.addEventListener("focus", () => toggleHoverEffect(true));
        el.addEventListener("blur", () => toggleHoverEffect(false));
      });




    });