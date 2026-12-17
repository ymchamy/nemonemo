function initEmbeddedMessaging() {
                try {
                        embeddedservice_bootstrap.settings.language = 'en_US'; // For example, enter 'en' or 'en-US'

                        embeddedservice_bootstrap.init(
                                '00DA0000000Yd7m',
                                'Live_Chat_for_AuctionZip_Web',
                                'https://invaluable.my.site.com/ESWLiveChatforAuctionZ1711146034745',
                                {
                                        scrt2URL: 'https://invaluable.my.salesforce-scrt.com'
                                }
                        );
                } catch (err) {
                        console.error('Error loading Embedded Messaging: ', err);
                }
        };