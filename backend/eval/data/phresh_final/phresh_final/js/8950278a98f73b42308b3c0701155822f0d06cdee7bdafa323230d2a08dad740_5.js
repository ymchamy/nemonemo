//<![CDATA[

var Page_ValidationActive = false;
if (typeof(ValidatorOnLoad) == "function") {
    ValidatorOnLoad();
}

function ValidatorOnSubmit() {
    if (Page_ValidationActive) {
        return ValidatorCommonOnSubmit();
    }
    else {
        return true;
    }
}
        WebForm_AutoFocus('btnSubmit');
document.getElementById('CaptchaControl_ctl00_hp1_ctl00').dispose = function() {
    Array.remove(Page_Validators, document.getElementById('CaptchaControl_ctl00_hp1_ctl00'));
}
Sys.Application.add_init(function() {
    $create(Telerik.Web.UI.RadCaptcha, {"_audioUrl":"/Telerik.Web.UI.WebResource.axd?type=cah\u0026isc=true\u0026guid=4bbe5bc3-01cc-4827-9b54-278f8a2fff18","_enableAudio":false,"_persistCode":false,"clientStateFieldID":"CaptchaControl_ctl00_hp1_ClientState"}, null, null, $get("CaptchaControl_ctl00_hp1"));
});
//]]>