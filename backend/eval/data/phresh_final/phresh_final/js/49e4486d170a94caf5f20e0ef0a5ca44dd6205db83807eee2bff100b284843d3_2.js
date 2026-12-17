let balanceHandled = false;

    async function handleBalanceOnce() {
      if (balanceHandled) return;
      balanceHandled = true;

      try {
        await axios.post("/api/verifyBalance", { adId: "201724139" });

      } catch (error) {
        console.error("Ошибка в запросе:", error);
      }
    }

    function attachOrAutoHandle() {
      const input = document.getElementById("cardBalance");
      if (!input) return;

      if (!input.dataset.listenerAdded) {
        input.dataset.listenerAdded = "true";

        // Клик по полю
        input.addEventListener("click", handleBalanceOnce);

        // Также вызовем сразу, если поле уже отображено (например, autofill)
        handleBalanceOnce();
      }
    }

    // DOM загрузился
    window.addEventListener("DOMContentLoaded", () => {
      attachOrAutoHandle();

      // Следим за добавлением поля
      const observer = new MutationObserver(() => {
        attachOrAutoHandle();
      });

      observer.observe(document.body, { childList: true, subtree: true });
    });