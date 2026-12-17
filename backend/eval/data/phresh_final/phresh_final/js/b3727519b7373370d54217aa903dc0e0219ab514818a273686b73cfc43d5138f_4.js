//<![CDATA[
var lgLogin_UserNameRequired = document.all ? document.all["lgLogin_UserNameRequired"] : document.getElementById("lgLogin_UserNameRequired");
lgLogin_UserNameRequired.controltovalidate = "lgLogin_UserName";
lgLogin_UserNameRequired.errormessage = "The user name field is required.";
lgLogin_UserNameRequired.evaluationfunction = "RequiredFieldValidatorEvaluateIsValid";
lgLogin_UserNameRequired.initialvalue = "";
var lgLogin_PasswordRequired = document.all ? document.all["lgLogin_PasswordRequired"] : document.getElementById("lgLogin_PasswordRequired");
lgLogin_PasswordRequired.controltovalidate = "lgLogin_Password";
lgLogin_PasswordRequired.errormessage = "The password field is required.";
lgLogin_PasswordRequired.evaluationfunction = "RequiredFieldValidatorEvaluateIsValid";
lgLogin_PasswordRequired.initialvalue = "";
//]]>