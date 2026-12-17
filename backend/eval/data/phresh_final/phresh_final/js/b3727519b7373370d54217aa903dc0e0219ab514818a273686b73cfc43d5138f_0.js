function putTestCookie() {
            var dtDate = new Date();
            dtDate.setTime(dtDate.getTime() + 86400000); // Add a day to the current time
            var strExpireDate = dtDate.toUTCString();

            document.cookie = 'ddokJStest=passed; expires=' + strExpireDate + '; path=/;secure;samesite=lax';
        }

        function ShowHidePassword() {
            var txtPass = document.getElementById('lgLogin_Password');
            var lbtnShowHide = document.getElementById('lbtnShowHide');

            if (txtPass.type == "password") {
                txtPass.setAttribute("type", "text");
                lbtnShowHide.textContent = 'Hide';
            }
            else {
                txtPass.setAttribute("type", "password");
                lbtnShowHide.textContent = 'Show';
            }
        };