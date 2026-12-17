insite.core.signInUrl = "/MyAccount/SignIn";
        insite.core.generalErrorText = "An error has occurred. We apologize for the inconvenience.";
        insite.core.dateTimeFormat = "M/d/yyyy";
        var insiteMicrositeUriPrefix = "";
        var insiteBasicAuthHeader = "isc:009AC476-B28E-4E33-8BAE-B5F103A142BC";
        var insiteScope = "iscapi";
                    insite.core.checkForIFrame();

        $(window).load(function () {
            insite.core.setup();
            insite.responsive.setup();
            insite.nav.setup();
        });