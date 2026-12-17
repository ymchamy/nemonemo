var recentCookieModal = JSON.parse(localStorage.getItem("croRecentProducts"));
  var modalAll = "";
  if (recentCookieModal) {
    for (var i = 0; i < recentCookieModal.length; i++) {
      var productModal = recentCookieModal[i];
      modalAll +=
        `<li>
<a href="` +
        productModal.url +
        `">
<div class="modal-product-box">
<div class="modal-image-container">
<img src="` +
        productModal.img +
        `" alt="` +
        productModal.title +
        `" class="modal-product-image">
</div>
<div class="modal-product-details">
<p class="modal-product-brand">` +
        productModal.brand +
        `</p>
<p class="modal-product-title">` +
        productModal.title +
        `</p>
<p class="modal-product-price">` +
        productModal.price +
        `</p>
</div>
</div>
</a>
</li>`;
    }
 
    console.log("modalAll", modalAll);
    if (modalAll) {
      var modalButton =
        `<div class="modalCRO-wrapper modalCRO--hide" id="modalCRO-alert"><div class="modalCRO-alert">
<div class="modal-header">
<span>Recently Viewed Products</span>
<span class="close" onclick="hideModal();">&times;</span>
</div>
<div class="modal-body">
         ` +
        modalAll +
        `</div></div></div>`;
    }
    console.log("modalButton", modalButton);
  }
 
  try {
    waitForElement1(".page-header", (element) => {
      var alert = element;
      if (modalAll) {
        alert.insertAdjacentHTML("beforebegin", modalButton);
      }
    });
  } catch (error) {
    console.error(error);
  }
 
  function showModal() {
    const modalCRO = document.querySelector("#modalCRO-alert");
    const rvDd = document.querySelector(".RVDropdown");
    if (rvDd) {
      rvDd.style.display = "none";
    }
    if (modalCRO) {
      modalCRO.classList.remove("modalCRO--hide");
      modalCRO.classList.add("modalCRO--visible");
    }
  }
 
  function hideModal() {
    const modalCRO = document.querySelector("#modalCRO-alert");
    if (modalCRO) {
      modalCRO.classList.remove("modalCRO--visible");
      modalCRO.classList.add("modalCRO--hide");
    }
  }
 
  function waitForElement1(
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