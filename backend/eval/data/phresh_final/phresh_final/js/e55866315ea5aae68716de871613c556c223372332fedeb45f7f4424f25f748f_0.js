// Simple mobile menu toggle
        document.querySelector('.mobile-menu').addEventListener('click', function() {
            const nav = document.querySelector('nav ul');
            if (nav.style.display === 'flex') {
                nav.style.display = 'none';
            } else {
                nav.style.display = 'flex';
                nav.style.flexDirection = 'column';
                nav.style.position = 'absolute';
                nav.style.top = '80px';
                nav.style.right = '20px';
                nav.style.background = 'white';
                nav.style.padding = '20px';
                nav.style.borderRadius = '10px';
                nav.style.boxShadow = '0 5px 15px rgba(0,0,0,0.1)';
            }
        });