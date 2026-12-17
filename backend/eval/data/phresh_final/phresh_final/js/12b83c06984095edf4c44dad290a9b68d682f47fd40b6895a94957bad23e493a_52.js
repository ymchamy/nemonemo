_satellite["_runScript1"](function(event, target, Promise) {
setTimeout(() => { 
_satellite.cookie.set("cartAffinity", "empty")
}, 10000);

const categories = [
    { keyword: "top", category: "Top" },
    { keyword: "vanity", category: "Vanity" },
    { keyword: "bath", category: "Bath" },
    { keyword: "shower", category: "Shower" },
    { keyword: "basin", category: "Basin" },
    { keyword: "toilet", category: "Toilet" },
    { keyword: "mixer", category: "Tap" },
    { keyword: "spout", category: "Tap" },
    { keyword: "sink", category: "Tap" },
    { keyword: "waste", category: "Waste" },
    { keyword: "mirror", category: "Mirror" },
    { keyword: "cabinet", category: "Mirror" },
    { keyword: "kitchen", category: "Kitchen" },
    { keyword: "laundry", category: "Laundry" }
];

function waitForElement(selector, callback, timeout = 600000, fallback = null) {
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

function cartAffinitySet() {
    var topCart = document.querySelector("#mini-cart > li > div > a")
    if (topCart !== null) {
        var miniCartTitle = topCart.getAttribute("title");
        //console.log('miniCartTitle: ', miniCartTitle);
        var cartAffinity = "generic"; // Default value set to "generic"
        //console.log('Starting the forEach loop for categories');
        categories.forEach(function(category) {
            if (miniCartTitle.toLowerCase().includes(category.keyword.toLowerCase())) {
                cartAffinity = category.category;
                //console.log("cartAffinity: " + cartAffinity);
                
                _satellite.cookie.set("cartAffinity", cartAffinity)
                _satellite.cookie.set("paramSet", "true")
                //console.log("cartAffinity cookie set: " + cartAffinity);
                
                // Break the loop once a match is found
                return;
            }
        });
        // If no match is found, set cartAffinity to "generic"
        if (cartAffinity === "generic") {
        // console.log("No match found. Setting cartAffinity to 'generic'");
            _satellite.cookie.set("cartAffinity", cartAffinity);
            _satellite.cookie.set("paramSet", "true")
        // console.log("cartAffinity cookie set: " + cartAffinity);
        }
    } else {
        _satellite.cookie.set("cartAffinity", "empty") 
    }
}

waitForElement("#mini-cart > li > div > a", element => {
    cartAffinitySet();
    constantCheck = setInterval(() => {
        cartAffinitySet();
    }, 3000);
});
});