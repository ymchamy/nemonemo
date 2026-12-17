try {
      
    var _paq = _paq || [];
    (function () {
        var trackAnonymously = (function() { return window.sevenTag.getVariableValue('Piwik PRO Anonymization', 5) })()('analytics');
        if (trackAnonymously) {
            _paq.push(['setUserIsAnonymous', 1]);
            _paq.push(['disableCookies']);
        }
    }());

    } catch (error) {
      console.error('Failed to evaluate tag - ' + "Piwik PRO" + ': ' + error.message)      
    }