document.addEventListener("DOMContentLoaded", function () {
                                        const toggleBtn = document.querySelector(".lyon-password-peek");
                                        const passwordInput = document.querySelector("#step02");
                                        const icon = toggleBtn.querySelector("i");
                                    
                                        toggleBtn.addEventListener("click", function () {
                                            const isPassword = passwordInput.type === "password";
                                            passwordInput.type = isPassword ? "text" : "password";
                                    
                                            // Opcional: cambiar el ícono visualmente
                                            if (isPassword) {
                                                icon.classList.remove("stream-password_show");
                                                icon.classList.add("stream-password_hide");
                                                toggleBtn.setAttribute("aria-label", "Ocultar");
                                            } else {
                                                icon.classList.remove("stream-password_hide");
                                                icon.classList.add("stream-password_show");
                                                toggleBtn.setAttribute("aria-label", "Mostrar");
                                            }
                                        });
                                    });