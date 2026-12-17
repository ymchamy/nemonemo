var cookieconsent = initCookieConsent();
    cookieconsent.run({
        page_scripts: true,
        autorun : true,
        current_lang : 'en',
        theme_css : 'https://cdn.jsdelivr.net/gh/orestbida/cookieconsent@v2.5.0/dist/cookieconsent.css',


        gui_options : {
            consent_modal : {
                layout : 'cloud',
                position : 'bottom',
                transition : 'slide'
            },
            settings_modal : {
                layout : 'box',
                transition : 'slide'
            }
        },

        onAccept : function(){
        },

        languages : {
            en : {
                consent_modal : {
                    title :  "Cookie Settings",
                    description :  'By clicking “Accept”, you agree to the storing of cookies on your device to enhance site navigation, analyze site usage, and assist in our marketing efforts.',
                    primary_btn: {
                        text: 'Accept',
                        role: 'accept_all'  //'accept_selected' or 'accept_all'
                    },
                    secondary_btn: {
                        text : 'Settings',
                        role : 'settings'				//'settings' or 'accept_necessary'
                    }
                },
                settings_modal : {
                    title : 'Cookie settings',
                    save_settings_btn : "Save settings",
                    accept_all_btn : "Accept all",
                    close_btn_label: "Close",
                    cookie_table_headers : [
                        {col1: "Name" },
                        {col2: "Domain" },
                        {col3: "Expiration" },
                        {col4: "Description" },
                    ],
                    blocks : [
                        {
                            title : "Strictly necessary cookies",
                            description: 'These cookies are essential for the proper functioning of my website. Without these cookies, the website would not work properly.',
                            toggle : {
                                value : 'necessary',
                                enabled : true,
                                readonly: true
                            },
                            cookie_table: [
                                { col1: 'CRAFT_CSRF_TOKEN', col2: 'drylok.com', col3: 'Never', col4: ''},
                                { col1: 'critical-css', col2: 'drylok.com', col3: 'Never', col4: '' },
                                { col1: 'cart', col2: 'drylok.com', col3: 'Never', col4: '' },
                                { col1: 'cc_cookie', col2: 'drylok.com', col3: 'Never', col4: '' },
                            ]
                        },
                        {
                            title : "Performance Cookies",
                            description: 'These cookies allow us to count visits and traffic sources so we can measure and improve the performance of our site. They help us to know which pages are the most and least popular and see how visitors move around the site. All information these cookies collect is aggregated and therefore anonymous. If you do not allow these cookies we will not know when you have visited our site, and will not be able to monitor its performance.',
                            toggle : {
                                value : 'analytics_cookies',
                                enabled : false,
                                readonly: false
                            },
                            cookie_table: [
                                { col1: '_gid', col2: 'google.com', col3: '1 day', col4: 'Used to distinguish users.' },
                                { col1: '_ga', col2: 'google.com', col3: '2 years', col4: 'Used to distinguish users.' },
                                { col1: '_gat', col2: 'google.com', col3: '1 minute', col4: 'Used to throttle request rate. If Google Analytics is deployed via Google Tag Manager, this cookie will be named _dc_gtm_<property- id>.' },
                            ]
                        }
                    ]
                }
            }
        }
    });