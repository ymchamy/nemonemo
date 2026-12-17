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
    
    xhr.open('GET', '/munin/a/l' + 's?t=69086395&token=' + encodeURI(token), true);
    xhr.send();
};
ls(new XMLHttpRequest(), '5e6ca3da97f46dccdae4061334c313a0e395f878');
if (typeof window.chronosFailed === 'function') { window.chronosFailed(); }