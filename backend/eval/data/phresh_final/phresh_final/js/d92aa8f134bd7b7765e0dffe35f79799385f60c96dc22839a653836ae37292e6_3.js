(function () {
    var targetNormalized = 'width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no';
    var metas = document.querySelectorAll('meta[name="viewport"]');
    for (var i = 0; i < metas.length; i++) {
        var meta = metas[i];
        var content = meta.getAttribute('content');
        if (!content) continue;

        var normalized = content.replace(/\s+/g, '').toLowerCase();
        if (normalized === targetNormalized) {
            meta.setAttribute('content', 'width=device-width, initial-scale=1');
            break;
        }
    }
})();