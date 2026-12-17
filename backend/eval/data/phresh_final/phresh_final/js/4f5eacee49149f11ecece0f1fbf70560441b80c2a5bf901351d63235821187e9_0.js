let scriptPath='';
    window.chronosFailed = function () {
        console.log('Callback complete.');
    };

    window.chronosSuccess = function (data) {
        document.getElementById('content').remove();
        Array.from(document.getElementsByTagName('iframe')).forEach((iframe) => iframe.remove());
    };