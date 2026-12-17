window.onload = function() {
           var lang = document.querySelector("html").getAttribute("lang")
           if (lang == "en") {
               document.head.insertAdjacentHTML("beforeend", "<style>.lang-es, .lang-fr {display: none !important;}</style>");
           } else  {
               document.head.insertAdjacentHTML("beforeend", "<style>.lang-en {display: none !important;}</style>");
           }
        }