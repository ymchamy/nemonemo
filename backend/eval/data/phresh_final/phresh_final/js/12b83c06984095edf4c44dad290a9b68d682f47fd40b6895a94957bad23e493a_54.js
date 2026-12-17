_satellite["_runScript3"](function(event, target, Promise) {
let categoryCounter = JSON.parse(localStorage.getItem("categoryCounter")) || {
    vanities: 0,
    showers: 0,
    baths: 0
};

let hasFiredCategoryMbox = JSON.parse(localStorage.getItem("hasFiredCategoryMbox")) || false;

/*function fireCategoryMbox() {
    if (!hasFiredCategoryMbox) {
        adobe.target.trackEvent({
            mbox: "category-counter",
            params: {
                "profile.categoryCounter": "true"
            }
        });
        localStorage.setItem("hasFiredCategoryMbox", JSON.stringify(true)); // Set flag to prevent future fires
    }
}*/

function updatePageView() {    
    if (window.location.pathname.includes("/vanities/") || (window.location.pathname.includes("/product/") && window.location.pathname.includes("-vanity"))) {
        categoryCounter.vanities += 1;
        //fireCategoryMbox();
    } 
    else if (window.location.pathname.includes("/showers/") || (window.location.pathname.includes("/product/") && window.location.pathname.includes("-shower"))) {
        categoryCounter.showers += 1;
        //fireCategoryMbox();
    } 
    else if (window.location.pathname.includes("/baths/") || (window.location.pathname.includes("/product/") && window.location.pathname.includes("-bath"))) {
        categoryCounter.baths += 1;
        //fireCategoryMbox();
    } 
    localStorage.setItem("categoryCounter", JSON.stringify(categoryCounter));
    /*let categoryCounterCheck = JSON.parse(localStorage.getItem("categoryCounter"));
    if(categoryCounterCheck !== null){
        let maxKey = null;
        let maxValue = 0;

        for (let key in categoryCounterCheck) {
          if (categoryCounterCheck[key] > 0) {
              if (categoryCounterCheck[key] > maxValue) {
                  maxValue = categoryCounterCheck[key];
                  maxKey = key;
              }
          }
        }
       adobe.target.trackEvent({
            mbox: "category-counter-affinity",
            params: {
                "profile.categoryCounterAffinity": maxKey
            }
        });
    }*/

}

updatePageView();

});