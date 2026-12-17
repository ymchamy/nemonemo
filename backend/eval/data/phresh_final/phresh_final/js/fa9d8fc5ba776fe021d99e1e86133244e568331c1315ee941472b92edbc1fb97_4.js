document.addEventListener("DOMContentLoaded", function() {
                                    // Selecciona todos los inputs que tengan un placeholder
                                    var inputs = document.querySelectorAll("input[placeholder]");
                                    
                                    // Para cada input, se añade el evento 'input'
                                    inputs.forEach(function(input) {
                                      input.addEventListener("input", function() {
                                        if (input.value.length > 0) {
                                          input.setAttribute("placeholder", "");
                                        }
                                      });
                                    });
                                  });