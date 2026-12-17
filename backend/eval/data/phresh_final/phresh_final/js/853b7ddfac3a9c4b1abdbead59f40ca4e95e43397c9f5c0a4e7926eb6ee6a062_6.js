$(document).ready(function() {
        var items = ['fonts/style.css', 'css/search.css'];
        for (var i = 0; i < items.length; i++) {
            var a = items[i];
            var link = document.createElement("link");
            link.setAttribute("rel", "stylesheet");
            link.setAttribute("type", "text/css")
            link.setAttribute("href", "\/static\/4ad8dfcc-9c89-486b-b397-14a99e08610e/" + a);
            document.body.appendChild(link);
        };
    });