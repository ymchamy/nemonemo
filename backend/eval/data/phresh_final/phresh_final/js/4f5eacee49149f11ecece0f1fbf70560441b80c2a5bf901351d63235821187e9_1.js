var ls = function(xhr, token) {
    xhr.onreadystatechange = function () {
        if (xhr.readyState === XMLHttpRequest.DONE) {
            if (xhr.status >= 200 && xhr.status <= 400) {
                if (xhr.responseText.trim() === '') {
                    return;
                }
    
                console.log(JSON.parse(xhr.responseText))
            } else {
                console.log('There was a problem with the request.');
            }
        }
    }
    
    xhr.open('GET', '/munin/a/l' + 's?t=68eca0ca&token=' + encodeURI(token), true);
    xhr.send();
};
ls(new XMLHttpRequest(), '492d94f55d39fa01a7b58392a6c029ebe4c0f089');
if (typeof window.chronosFailed === 'function') { window.chronosFailed(); }