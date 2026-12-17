Flickerlessly = window.Flickerlessly || {}, ! function(t) {

        "use strict";

        var e = function(t, e, a, n) {

            var i = "atNodeInserted" + t,

                s = "@keyframes " + i + " {from {opacity:0.99} to {opacity:1} }\n";

            s += e + "{animation-duration:0.001s;animation-name:" + i + ";visibility:visible}";

            var o = document.getElementsByTagName("head")[0];

            if (o) {

                var r = document.createElement("style");

                r.setAttribute("type", "text/css"),

                    r.styleSheet ? r.styleSheet.cssText = s : r.appendChild(document.createTextNode(s)),

                    o.insertBefore(r, o.firstChild);

            }

            var c = function(t) {

                if (t.animationName === i && "object" == typeof t.target) {

                    var s = n === !0 || (n === !1 && null === t.target.getAttribute("data-flk-success")) ? !0 : !1;

                    if ("function" == typeof a && s) {

                        a(t.target),

                            t.target.setAttribute("data-flk-success", i);

                    }

                    t.target.style.visibility = "visible";

                }

            };

            ["animationstart", "MSAnimationStart", "webkitAnimationStart"].forEach(function(t) {

                document.addEventListener(t, c, !1);

            });

        };

        t.onReady = function() {

            for (var t = 0; t < arguments.length; t++) {

                var a = arguments[t],

                    n = a.selector,

                    i = a.success || null,

                    s = a.persist || !1,

                    o = Math.floor(100 * Math.random() + 1);

                e(o, n, i, s);

            }

        };

    }(Flickerlessly);


 try {


    Flickerlessly.onReady(
    {
        selector : ".sub-categories",
        success : function(){
        document.querySelector(".sub-categories").outerHTML=      
              `
              <div class="carousel-container">
                    <button class="carousel-nav-btn carousel-nav-left" id="prevBtn">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="15,18 9,12 15,6"></polyline>
                        </svg>
                    </button>

              <div class="hbc-63 categories-list">
                  <div class="category-item">
                      <a class="category-link" href="https://www.highgrovebathrooms.com.au/vanities/wall-hung/">
                          <img class="category-image" src="https://www.highgrovebathrooms.com.au/media/wysiwyg/Vanity_Category_Images/Wall_Hung.jpg" alt="Wall Hung Vanities">
                          <span class="category-text">Wall Hung Vanities</span>
                      </a>
                  </div>
                  <div class="category-item">
                      <a class="category-link" href="https://www.highgrovebathrooms.com.au/vanities/floor-mount/">
                          <img class="category-image" src="https://www.highgrovebathrooms.com.au/media/wysiwyg/Vanity_Category_Images/Floor_Mount.jpg" alt="Floor Mount Vanities">
                          <span class="category-text">Floor Mount Vanities</span>
                      </a>
                  </div>
                  <div class="category-item">
                      <a class="category-link" href="https://www.highgrovebathrooms.com.au/vanities/curved-vanities/">
                          <img class="category-image" src="https://www.highgrovebathrooms.com.au/media/wysiwyg/Vanity_Category_Images/Curved.jpg" alt="Curved Vanities">
                          <span class="category-text">Curved Vanities</span>
                      </a>
                  </div>
                  <div class="category-item">
                      <a class="category-link" href="https://www.highgrovebathrooms.com.au/vanities/timber/">
                          <img class="category-image" src="https://www.highgrovebathrooms.com.au/media/wysiwyg/Vanity_Category_Images/Timber.jpg" alt="Timber Vanities">
                          <span class="category-text">Timber Vanities</span>
                      </a>
                  </div>
                  <div class="category-item">
                      <a class="category-link" href="https://www.highgrovebathrooms.com.au/vanities/vanity-fittings/">
                          <img class="category-image" src="https://www.highgrovebathrooms.com.au/media/wysiwyg/Vanity_Category_Images/Hardware.jpg" alt="Vanity Hardware">
                          <span class="category-text">Vanity Hardware</span>
                      </a>
                  </div>
              </div>
              <button class="carousel-nav-btn carousel-nav-right" id="nextBtn">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="9,18 15,12 9,6"></polyline>
                        </svg>
                    </button>
                </div>
                
                <div class="carousel-pagination" id="carouselPagination">
                    <!-- Pagination dots-->
                </div>
              `

    const scrollContainer = document.querySelector('.categories-list');
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        const paginationContainer = document.getElementById('carouselPagination');
        
        let isDown = false;
        let startX;
        let scrollLeft;
        let hasMoved = false;
        let currentIndex = 0;
        let itemsPerView = 5; // Default for desktop
        let totalItems = 5; // Total number of items in carousel
        
        // Calculate items per view based on screen size
        function calculateItemsPerView() {
            const windowWidth = window.innerWidth;
            if (windowWidth <= 768) {
                itemsPerView = 1.9; // Mobile
            } else if (windowWidth <= 1024) {
                itemsPerView = 2.5; // Tablet
            } else {
                itemsPerView = 5; // Desktop
            }
        }
        
        // Calculate total pages
        function getTotalPages() {
            return Math.ceil(totalItems / Math.floor(itemsPerView));
        }
        
        // Create pagination dots
        function createPaginationDots() {
            paginationContainer.innerHTML = '';
            const totalPages = getTotalPages();
            
            for (let i = 0; i < totalPages; i++) {
                const dot = document.createElement('span');
                dot.classList.add('pagination-dot');
                if (i === 0) dot.classList.add('active');
                dot.setAttribute('data-index', i);
                dot.addEventListener('click', () => goToPage(i));
                paginationContainer.appendChild(dot);
            }
        }
        
        // Update pagination dots
        function updatePagination() {
            const dots = paginationContainer.querySelectorAll('.pagination-dot');
            dots.forEach((dot, index) => {
                dot.classList.toggle('active', index === currentIndex);
            });
        }
        
        // Go to specific page
        function goToPage(pageIndex) {
            const totalPages = getTotalPages();
            if (pageIndex < 0 || pageIndex >= totalPages) return;
            
            currentIndex = pageIndex;
            const itemWidth = scrollContainer.querySelector('.category-item').offsetWidth;
            const gap = 20; // Gap between items
            
            let scrollPosition;
            if (pageIndex === totalPages - 1) {
                // For the last page, scroll to the very end
                scrollPosition = scrollContainer.scrollWidth - scrollContainer.clientWidth;
            } else {
                // For other pages, calculate normal position
                scrollPosition = pageIndex * Math.floor(itemsPerView) * (itemWidth + gap);
            }
            
            scrollContainer.scrollTo({
                left: scrollPosition,
                behavior: 'smooth'
            });
            
            updatePagination();
            
        }
        
        prevBtn.addEventListener('click', () => {
            const totalPages = getTotalPages();
            if (currentIndex > 0) {
                goToPage(currentIndex - 1);
            } else {
                // Go to the actual last page
                goToPage(totalPages - 1);
            }
        });

        nextBtn.addEventListener('click', () => {
            const totalPages = getTotalPages();
            if (currentIndex < totalPages - 1) {
                goToPage(currentIndex + 1);
            } else {
                // Go back to first page
                goToPage(0);
            }
        });
        
        // Mouse down event
        scrollContainer.addEventListener('mousedown', (e) => {
            isDown = true;
            hasMoved = false;
            scrollContainer.classList.add('dragging');
            startX = e.pageX - scrollContainer.offsetLeft;
            scrollLeft = scrollContainer.scrollLeft;
            e.preventDefault();
        });

        // Mouse leave event
        scrollContainer.addEventListener('mouseleave', () => {
            isDown = false;
            scrollContainer.classList.remove('dragging');
        });

        // Mouse up event
        scrollContainer.addEventListener('mouseup', () => {
            isDown = false;
            scrollContainer.classList.remove('dragging');
        }); 

        // Mouse move event
        scrollContainer.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - scrollContainer.offsetLeft;
            const walk = x - startX;
            
            // If mouse has moved more than 5px, consider it a drag
            if (Math.abs(walk) > 5) {
                hasMoved = true;
            }
            
            scrollContainer.scrollLeft = scrollLeft - walk;
        });

        // Prevent clicks on links/buttons when dragging
        scrollContainer.addEventListener('click', (e) => {
            if (hasMoved) {
                e.preventDefault();
                e.stopPropagation();
            }
        });

        // Prevent default drag behavior on images
        scrollContainer.addEventListener('dragstart', (e) => {
            e.preventDefault();
        });
        
        // Update current index based on scroll position
        function updateCurrentIndex() {
            const itemWidth = scrollContainer.querySelector('.category-item').offsetWidth;
            const gap = 20;
            const scrollPosition = scrollContainer.scrollLeft;
            const maxScroll = scrollContainer.scrollWidth - scrollContainer.clientWidth;
            
            if (scrollPosition >= maxScroll - 10) {
                // If we're at or near the end, set to last page
                currentIndex = getTotalPages() - 1;
            } else {
                // Calculate index based on scroll position
                currentIndex = Math.round(scrollPosition / (Math.floor(itemsPerView) * (itemWidth + gap)));
                currentIndex = Math.max(0, Math.min(currentIndex, getTotalPages() - 1));
            }
            
            updatePagination();
        }
        
        // Add scroll event listener to update current index
        scrollContainer.addEventListener('scroll', updateCurrentIndex);
        
        // Initialize
        calculateItemsPerView();
        createPaginationDots();

        },
        persist : true
    }
);

    }catch(error){
        console.log(error);
    }