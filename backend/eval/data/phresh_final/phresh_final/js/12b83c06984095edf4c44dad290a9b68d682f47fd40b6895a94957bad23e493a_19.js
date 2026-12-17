require([
    'jquery',
    'uiComponent',
    'Magento_Customer/js/customer-data'
], function ($) {
    var params = new URLSearchParams(window.location.search);
    var accountContainer = document.getElementById('miniAccountContainer');
    var forgotError = document.getElementById('forgot-error');
    var forgotSuccess = document.getElementById('forgot-success');
    var forgotTab = document.getElementById('forgot-tab');

    if (params.get('unable')) {
        forgotError.innerText = 'This email is not linked to an existing account. Please register to create an account';
        $('#createAccountBtn').removeClass("d-none");
    } else if (params.get('emailinc')) {
        forgotError.innerText = 'The email address is incorrect. Verify the email address and try again.';
    } else if (params.get('enteremail')) {
        forgotError.innerText = 'Please enter your email.';
    } else if (params.get('success')) {
        forgotSuccess.innerText = 'An email has been sent with reset instructions.';
    }

    // If forgot password message, open that screen/tab
    if (params.get('f')) {
        accountContainer.classList.add('active');
        forgotTab.click();
    }

    $(document).on('click','#createAccountBtn',function() {
        $("#new-tab").trigger("click")
    });
});

function triggerExisting(e) {
    e.preventDefault();
    document.getElementById('existing-tab').click();
}