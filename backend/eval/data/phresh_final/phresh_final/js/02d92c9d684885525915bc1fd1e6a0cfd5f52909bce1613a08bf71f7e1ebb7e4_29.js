(function() {
				'use strict';
				
				/**
				 * Listen to the global player events.
				 */
				window.addEventListener( 'message', function( event ) {
					if ( event.origin != window.location.origin ) {
						return false;
					}

					if ( ! event.data.hasOwnProperty( 'message' ) ) {
						return false;
					}

					const iframes = document.querySelectorAll( '.aiovg-player iframe' );

					for ( let i = 0; i < iframes.length; i++ ) {
						const iframe = iframes[ i ];
						
						if ( event.source == iframe.contentWindow ) {
							continue;
						}

						if ( event.data.message == 'aiovg-cookie-consent' ) {
							const src = iframe.src;

							if ( src.indexOf( 'nocookie=1' ) == -1 ) {
								const url = new URL( src );

								const searchParams = url.searchParams;
								searchParams.set( 'nocookie', 1 );

                    			url.search = searchParams.toString();

								iframe.src = url.toString();
							}
						}

						if ( event.data.message == 'aiovg-video-playing' ) {
							iframe.contentWindow.postMessage({
								message: 'aiovg-video-pause' 
							}, window.location.origin );
						}
					}
				});

			})();