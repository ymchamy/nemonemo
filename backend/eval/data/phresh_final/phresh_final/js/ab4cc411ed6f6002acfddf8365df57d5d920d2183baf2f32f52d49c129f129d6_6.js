window.__uid2 = window.__uid2 || {};
        window.__uid2.callbacks = window.__uid2.callbacks || [];
        
        window.__uid2.callbacks.push((eventType, payload) => {
            if (eventType === "SdkLoaded") {
                __uid2.init({
                    identity: window.amp_UID2_response.body
                });
            }
        });