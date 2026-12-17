document.body.style.visiblity = "hidden";
  const mobileBreakpoint = 1024;
  var recentCookie = JSON.parse(localStorage.getItem("croRecentProducts"));
 
  if (recentCookie) {
    var allProducts = "";
    for (var i = 0; i < Math.min(recentCookie.length, 5); i++) {
      const product = recentCookie[i];
      allProducts +=
        `<li class="CRO503Prod"><a
            href="` +
        product.url +
        `"
            onclick="handleItemClick(event)">
<div class="product-box">
<div class="image-container">
<img src="` +
        product.img +
        `" alt="` +
        product.title +
        `" class="product-image">
</div>
<div class="product-details">
<p class="product-brand">` +
        product.brand +
        `</p>
<p class="product-title">` +
        product.title +
        `</p>
<p class="product-price">` +
        product.price +
        `</p>
</div>
</div>
</a></li>`;
    }
 
    var dropdownButton =
      `<li class="dropdownCRO"><a class="RV-btn" onclick="RVbtnClick(event);"><span class="RV-span">↻ Recently Viewed Products <i class="arrow up"></i> </span></a>
<ul class="RVDropdown">
<li class="CROText">RECENTLY VIEWED PRODUCTS</li>
      ` +
      allProducts +
      `
<li class="seeAll"><a onclick="showModal();">See all viewed products</a></li>
</ul>
</li>`;
 
    var mobileLink =
      `
<li class="level0 nav-12 category-item category-kitchen---laundry nav-link parent ui-menu-item" role="none" id='nav-item-recently-viewed-products'>
<a class="nav-link ui-menu-item-wrapper" tabindex="-1" role="menuitem" onclick="clickCaretOveride(event, this)">
<span>↻ Recently Viewed Products</span>
</a>
<div class="submenu-wrapper ui-menu-item-wrapper" tabindex="-1" role="menuitem">
<div class="submenu-items"><p class="h3" aria-haspopup="true"><span class="ui-menu-icon ui-icon ui-icon-caret-1-e"></span>Recently Viewed Products</p>
<ul class="level0 submenu ui-menu ui-widget ui-widget-content ui-front" role="menu" aria-hidden="true" aria-expanded="false" 
          style="display: none;">
          ` +
      allProducts +
      `
</ul>
</div>
</div>
</li>`;
  } else {
    var dropdownButton = `<li class="dropdownCRO"><a class="RV-btn" onclick="RVbtnClick(event);"><span class="RV-span">↻ Recently Viewed Products <i class="arrow up"></i></span></a>
<ul class="RVDropdown">
<li><a href="#">You have no recently viewed products...</a></li>
</ul>
</li>`;
 
    var mobileLink = `
<li class="level0 nav-12 category-item category-kitchen---laundry nav-link parent ui-menu-item" role="none" id='nav-item-recently-viewed-products'>
<a class="nav-link ui-menu-item-wrapper" tabindex="-1" role="menuitem" onclick="clickCaretOveride(event, this)">
<span>Recently Viewed Products</span>
</a>
<div class="submenu-wrapper ui-menu-item-wrapper" tabindex="-1" role="menuitem">
<div class="submenu-items"><p class="h3" aria-haspopup="true"><span class="ui-menu-icon ui-icon ui-icon-caret-1-e"></span>Recently Viewed Products</p>
<ul class="level0 submenu ui-menu ui-widget ui-widget-content ui-front" role="menu" aria-hidden="true" aria-expanded="false" 
          style="display: none;">
<li><a href="#">You have no recently viewed products...</a></li>
</ul>
</div>
</div>
</li>`;
  }
 
  function handleItemClick(e) {
    e.stopPropagation();
  }
 
  function RVbtnClick(e) {
    let target = document.querySelector(".RVDropdown");
    if (target.style.display === "block") {
      target.style.display = "none";
      document.querySelector(".RV-span > i").setAttribute("class", "arrow up");
    } else {
      target.style.display = "block";
      document
        .querySelector(".RV-span > i")
        .setAttribute("class", "arrow down");
    }
  }
 
  try {
    waitForElement(".ui-menu", (element) => {
      window.addEventListener("resize", setRecentViewVisibility);
      function setRecentViewVisibility() {
        const recentViewProdNavEl = document.querySelector(
          "#nav-item-recently-viewed-products"
        );
 
        const dropdownCROEl = document.querySelector(".dropdownCRO");
 
        if (window.innerWidth > mobileBreakpoint) {
          if (!dropdownCROEl) {
            const links = document.querySelector("#miniAccountContainer");
            links.insertAdjacentHTML("beforebegin", dropdownButton);
            if (recentViewProdNavEl) recentViewProdNavEl.remove();
          }
        } else {
          if (!recentViewProdNavEl) {
            const parentNode =
              document.querySelector(".ui-menu-item").parentNode;
            const childCount = parentNode.childElementCount;
            const lastChild = parentNode.children[childCount - 1];
            lastChild.insertAdjacentHTML("afterend", mobileLink);
            if (dropdownCROEl) dropdownCROEl.remove();
          }
        }
      }
      //update image
      setRecentViewVisibility();
      document.body.style.visiblity = "visible";
    });
  } catch (error) {
    console.error(error);
    document.body.style.visiblity = "visible";
  }
 
  // close if the click is outside the dropdown
  document.addEventListener("click", function (event) {
    var rvDropdown = document.querySelector(".RVDropdown");
    var rvButton = document.querySelector(".RV-btn");
 
    // Check if the clicked element is inside the dropdown or the button
    var isClickInsideDropdown = rvDropdown.contains(event.target);
    var isClickInsideButton = rvButton.contains(event.target);
 
    // If the click is outside the dropdown and the button is not clicked, close the dropdown
    if (!isClickInsideDropdown && !isClickInsideButton) {
      rvDropdown.style.display = "none";
      document.querySelector(".RV-span > i").setAttribute("class", "arrow up");
    }
  });
 
  function clickCaretOveride(e, element) {
    if (!element.classList.contains("show")) {
      e.preventDefault();
      e.stopPropagation();
      element.classList.add("show");
      navCategory.innerText = "Recently Viewed Products";
      mainNav.classList.add("inner");
      navBack.hidden = false;
      selectedElem = element;
    }else{
      console.log("calling modal");
      e.stopPropagation();
      showModal();
    }
  }
 
  function waitForElement(
    selector,
    callback,
    timeout = 600000,
    fallback = null
  ) {
    let maxCount = timeout;
    const checkExist = setInterval(() => {
      maxCount -= 10;
      const element = document.querySelector(selector);
      if (element !== null) {
        clearInterval(checkExist);
        callback(element);
      } else if (maxCount <= 0) {
        clearInterval(checkExist);
        if (fallback !== null) {
          fallback();
        } else {
          timeOutReached();
        }
      }
    }, 50);
  }