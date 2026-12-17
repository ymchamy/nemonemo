// Create a condition that targets viewports at least 768px wide
var mediaQuery = window.matchMedia('(max-width: 1023px)');
var parentItems = document.querySelectorAll('.navigation .parent a.nav-link');
var navCategory = document.getElementById('navCategory');
var mainNav = document.getElementById('mainNav');
var navBack = document.getElementById('navBack');
var selectedElem = null;

mobileBehaviour(mediaQuery);
mediaQuery.addListener(mobileBehaviour);

function mobileBehaviour(e) {
  // Check if the media query is true
  if (e.matches) {
    // Then log the following message to the console
    toggleOnClick(true);
  } else {
    toggleOnClick(false);
  }
}

function toggleOnClick(isMobile) {
    for (let index = 0; index < parentItems.length; index++) {
        if (isMobile) {
            parentItems[index].setAttribute("onclick", 'clickCaret(event, this)');
        } else {
            parentItems[index].removeAttribute("onclick");
        }
    }
}

function clickCaret(e, element) {
    if (!element.classList.contains('show')) {
        e.preventDefault();
        e.stopPropagation();
        element.classList.add('show');
        navCategory.innerText = element.innerText;
        mainNav.classList.add('inner');
        navBack.hidden = false;
        selectedElem = element;
    }
}

function backToParent() {
    navCategory.innerText = 'Shop By Category';
    mainNav.classList.remove('inner');
    navBack.hidden = true;
    if (selectedElem) {
        selectedElem.classList.remove('show');
    }
}

// Making the account slider toggle open like the mobile navbar does
function toggleSetLocation() {
    if (document.getElementById('setLocationToggler')) {
        document.getElementById('setLocationToggler').click();
    }
}