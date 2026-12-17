function openModal(provider) {
        document.getElementById(`${provider}-modal`).classList.remove("hidden");
      }

      function closeModal(provider) {
        document.getElementById(`${provider}-modal`).classList.add("hidden");
      }