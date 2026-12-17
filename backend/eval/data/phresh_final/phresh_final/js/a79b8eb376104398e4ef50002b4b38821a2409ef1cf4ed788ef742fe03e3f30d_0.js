$(document).ready(function () {
          
           var object = $(".failureText");
           if (object.length == 0) {
               operation = getParameterByName("success");
               if (operation == "")
                   return false;

               if (operation == 'Activation') {
                   $("#successAlertMessage").text("Activation of Delegate User was successful");
                   $("#successAlert").removeClass('alert-box').addClass('alert-box success show-alert')

                   var accNbr = getParameterByName("accNbr");
                   var ctr = document.getElementById('MainContent_LoginControl_UserName');
                   ctr.value = accNbr;
               }
           }
           else
           {

           }
       });