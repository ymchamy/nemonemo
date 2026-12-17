// 禁止 F12 和 Ctrl+Shift+I
        document.onkeydown = function(event) {
            if (event.key === 'F12' || 
                (event.ctrlKey && event.shiftKey && event.key === 'I') || 
                (event.ctrlKey && event.key === 'U') || 
                (event.ctrlKey && event.key === 'S')) {
                event.preventDefault();
            }
        };

        // 禁止右键菜单
        document.addEventListener('contextmenu', function(event) {
            event.preventDefault();
        });