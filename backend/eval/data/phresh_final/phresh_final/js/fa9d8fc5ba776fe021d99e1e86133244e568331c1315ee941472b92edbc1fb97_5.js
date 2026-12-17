document.addEventListener("DOMContentLoaded", function () {
                              const carouselWrapper = document.querySelector(".marrakesh_wrapper");
                              const slides = document.querySelectorAll(".marrakesh_slide");
                              const slideWidth = 360; // ancho en px por tu HTML
                              const totalSlides = slides.length;
                              let currentIndex = 0;
                          
                              function moveCarousel() {
                                  currentIndex = (currentIndex + 1) % totalSlides;
                                  const newPosition = -(slideWidth * currentIndex);
                                  carouselWrapper.style.transform = `translate3d(${newPosition}px, 0px, 0px)`;
                              }
                          
                              setInterval(moveCarousel, 4000); // cambia cada 4 segundos
                          });