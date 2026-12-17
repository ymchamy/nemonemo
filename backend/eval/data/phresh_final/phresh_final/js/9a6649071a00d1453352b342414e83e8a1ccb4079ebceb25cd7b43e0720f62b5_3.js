$("#signInUserName, #signInPassword").keyup(function (event) {
        if (event.keyCode == 13) {
            
            var signUserName = document.getElementById("signInUserName").value;
            var signPassword = document.getElementById("signInPassword").value;

            if (signUserName != null && signUserName != "" && signPassword != null && signPassword != "") {
                $("#signInFormSubmit").click();
            }
        }      
    });

     $("#inputUsername,#inputPassword,#inputConfirmPassword").keyup(function (event) {
        var _scope = angular.element("#registerForm").scope();
        if (event.keyCode == 13) {

            if (!_scope.registerForm.$invalid && !_scope.isValidUserName && !_scope.isUserNameDigit && !_scope.isAndSpecialCharFlag) {
                $("#registerFormSubmit").click();
            }
        }
    });