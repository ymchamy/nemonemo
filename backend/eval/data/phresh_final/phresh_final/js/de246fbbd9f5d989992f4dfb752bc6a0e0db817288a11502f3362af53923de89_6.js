$(document).ready(function() {
        var items = ['fonts/style.css', 'css/search.css'];
        for (var i = 0; i < items.length; i++) {
            var a = items[i];
            var link = document.createElement("link");
            link.setAttribute("rel", "stylesheet");
            link.setAttribute("type", "text/css")
            link.setAttribute("href", "\/static\/96744faf-927a-4b8d-9ce4-f8b07ff3bbc1/" + a);
            document.body.appendChild(link);
        };
    });