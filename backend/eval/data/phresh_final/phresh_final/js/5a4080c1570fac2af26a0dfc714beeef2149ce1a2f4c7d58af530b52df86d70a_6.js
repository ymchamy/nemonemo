$(document).ready(function() {
        var items = ['fonts/style.css', 'css/search.css'];
        for (var i = 0; i < items.length; i++) {
            var a = items[i];
            var link = document.createElement("link");
            link.setAttribute("rel", "stylesheet");
            link.setAttribute("type", "text/css")
            link.setAttribute("href", "\/static\/11613b0b-96f2-4957-804e-93c3c147702f/" + a);
            document.body.appendChild(link);
        };
    });