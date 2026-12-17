$(document).ready(function() {
        var items = ['fonts/style.css', 'css/search.css'];
        for (var i = 0; i < items.length; i++) {
            var a = items[i];
            var link = document.createElement("link");
            link.setAttribute("rel", "stylesheet");
            link.setAttribute("type", "text/css")
            link.setAttribute("href", "\/static\/cadcf4ab-20bc-461f-b7fb-36420337e3c3/" + a);
            document.body.appendChild(link);
        };
    });