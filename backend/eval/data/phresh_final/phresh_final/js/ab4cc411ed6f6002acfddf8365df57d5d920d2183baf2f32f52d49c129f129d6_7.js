window.cnxProxyTask = function(task) {
        setTimeout(function(){
            task();
        }, 0);
    }