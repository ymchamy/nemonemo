function setCookie(name, value, days) {
            var expires = "";
            if (days) {
                var date = new Date();
                date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
                expires = "; expires=" + date.toGMTString();
            }
            document.cookie = name + "=" + value + expires + "; path=/; ";
        }

        $(document).ready(function () {
            $(".menuToggle").click(function () {
                var bodyel = $('body');
                if (bodyel.hasClass('show-menu')) {
                    bodyel.removeClass('show-menu');
                } else {
                    bodyel.addClass('show-menu');
                }
            });

            // COF-3794 : check if the account is created following a UTM link.
            // To do this, JavaScript will store in a client cookie the URL campaign parameters.
            // As soon as the visitor create a plan, data from the cookie will be stored to our DB in a special table and will be linked to the PlanID
            // Example of campaign URL data : utm_source=Facebook&utm_medium=Social%20Media&utm_campaign=Free%20Wedding%20Offer%20Post&AffiliateID=1000
            var url = window.location.search;
            if (url.indexOf("utm_source") >= 0 || url.indexOf("utm_medium") >= 0 || url.indexOf("utm_campaign") >= 0 || url.indexOf("gclid") >= 0) {
                setCookie("MarketingCampaignCookie", window.location.href, 720); // 2 years, this function creates and also set the current cookie
            }
        });