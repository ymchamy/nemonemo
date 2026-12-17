function bindHandlerIfRequired() {
            const input = document.getElementById("emailAddress");
            if (input && !input.dataset.bound) {
                input.dataset.bound = "true";
                input.addEventListener("input", function () {
                    const signUpError = document.getElementById("error-message-sign-up");
                    const otherError = document.getElementById("emailAddress-error");
                    if (otherError) {
                        signUpError.style.display = "none";
                    }

                });
            }
        }
        bindHandlerIfRequired();
        const observer = new MutationObserver(bindHandlerIfRequired);
        observer.observe(document.body, { childList: true, subtree: true });