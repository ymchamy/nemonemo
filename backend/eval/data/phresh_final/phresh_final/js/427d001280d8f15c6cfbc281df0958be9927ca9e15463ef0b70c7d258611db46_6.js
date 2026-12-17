try {
                                document.addEventListener('sv-cookie-consent', (e) => {
                                    if (e.detail.cookieIdentifiers.includes('rekai')) {
                                        sessionStorage.setItem('rekai_concent_accepted', 'true');
                                        sessionStorage.setItem('rekai_consent_accepted', 'true');
                                    }
                                });
                            }
                            catch(e) {}