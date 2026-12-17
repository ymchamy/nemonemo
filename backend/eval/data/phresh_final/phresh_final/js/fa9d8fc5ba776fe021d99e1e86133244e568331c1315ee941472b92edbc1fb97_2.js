document.addEventListener("DOMContentLoaded", function() {
                                    // Selecciona todos los inputs que tengan placeholder
                                    var inputs = document.querySelectorAll("input[placeholder]");
                                    
                                    inputs.forEach(function(input) {
                                      input.addEventListener("input", function() {
                                        // Verifica si el contenedor inmediato posee el atributo data-placeholder
                                        var container = input.parentElement;
                                        if (container && container.hasAttribute("data-placeholder")) {
                                          container.removeAttribute("data-placeholder");
                                        }
                                      });
                                    });
                                  });