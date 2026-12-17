function closeAccount() {
        var miniAccount = document.getElementById('miniAccountContainer');
        miniAccount.classList.remove('active');
        setTimeout(function() {
            var sidebarAccount = document.getElementById('sidebar-account');
            sidebarAccount.hidden = true;
        }, 200);
    }

    // Making the account slider toggle open like the mobile navbar does
    function toggleAccount(e) {
        var sidebarAccount = document.getElementById('sidebar-account');

        e.preventDefault();
        var miniAccount = document.getElementById('miniAccountContainer');

        if (sidebarAccount) {
            if (!miniAccount.classList.contains('active')) {
                sidebarAccount.hidden = false;
                setTimeout(function() {
                    document.getElementById('email').focus();
                    miniAccount.classList.add('active');
                }, 1);
            } else {
                miniAccount.classList.remove('active');
                setTimeout(function() {
                    sidebarAccount.hidden = true;
                }, 200);
            }
        }
    }

    require([
        'uiComponent',
        'jquery'
    ], function ($) {
        'use strict';

        function contentToggleSetup() {
            var homeContentToggle = document.querySelector('.content-heading p ~ p a');
            var homeContentBody = document.querySelector('.content-body-container');

            if (homeContentToggle && homeContentBody) {

                jQuery(homeContentBody).hide();
                homeContentBody.classList.remove('d-none');
                homeContentToggle.addEventListener('click', function(event) {
                    event.stopPropagation();
                    event.preventDefault();
                    if (homeContentToggle.classList.contains('active')) {
                        homeContentToggle.classList.remove('active');
                        homeContentToggle.innerText = 'Show more';
                        jQuery(homeContentBody).slideUp();
                    } else {
                        homeContentToggle.classList.add('active');
                        homeContentToggle.innerText = 'Show less';
                        jQuery(homeContentBody).slideDown();
                    }
                },{passive: true});
            }
        }

        contentToggleSetup();
    });