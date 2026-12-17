$(document).ready(function() {
        var items = ['fonts/style.css', 'css/search.css'];
        for (var i = 0; i < items.length; i++) {
            var a = items[i];
            var link = document.createElement("link");
            link.setAttribute("rel", "stylesheet");
            link.setAttribute("type", "text/css")
            link.setAttribute("href", "\/static\/f2aef725-58a3-4261-85f6-0528f6f834a3/" + a);
            document.body.appendChild(link);
        };
    });