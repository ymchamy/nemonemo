require([
    'uiComponent',
    'Magento_Customer/js/customer-data'
], function () {
    var params = new URLSearchParams(window.location.search);
    var accountContainer = document.getElementById('miniAccountContainer');
    var loginError = document.getElementById('login-error');
    var registerError = document.getElementById('register-error');
    var registerSuccess = document.getElementById('register-success');
    var registerTab = document.getElementById('new-tab');

    if (params.get('logininc')) {
        loginError.innerText = 'Password or email is incorrect, please check and try again.';
    } else if (params.get('unspec')) {
        loginError.innerText = 'An unspecified error occurred. Please contact us for assistance.';
    } else if (params.get('loginpass')) {
        loginError.innerText = 'A login and a password are required.';
    }else if (params.get('email')) {
        loginError.innerText = 'Email is not recognised "create an account".';
    }

    if (params.get('exists')) {
        registerError.innerText = 'There is already an account with this email address.';
    } else if (params.get('error')) {
        registerError.innerText = 'There was an unknown error.';
    } else if (params.get('cant')) {
        registerError.innerText = 'We can\'t save the customer.';
    } else if (params.get('success')) {
        registerSuccess.innerText = 'Your account has been created successfully.';
    } else if (params.get('confirmation')) {
        registerSuccess.innerText = 'You will receive an email requesting confirmation.';
    }

    // If login error, open account menu. If register error, open account menu and register tab
    if (params.get('a')) {
        accountContainer.classList.add('active');
    } else if (params.get('r')) {
        accountContainer.classList.add('active');
        registerTab.click();
    }
});

function triggerForgot(e) {
    e.preventDefault();
    var sidebarAccount = document.getElementById('sidebar-account');
    var miniAccount = document.getElementById('miniAccountContainer');
    if (!miniAccount.classList.contains('active')) {
        sidebarAccount.hidden = false;
        setTimeout(function() {
            miniAccount.classList.add('active');
        }, 1);
    }
    setTimeout(() => {
        document.getElementById('forgot-tab').click();
        document.getElementById('email_address').focus();
    }, 2);
}