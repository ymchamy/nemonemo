(function(w, d, x, id){
    s=d.createElement('script');
    s.src='https://dend6g4sigg57.cloudfront.net/amazon-connect-chat-interface-client.js';
    s.async=1;
    s.id=id;
    d.getElementsByTagName('head')[0].appendChild(s);
    w[x] =  w[x] || function() { (w[x].ac = w[x].ac || []).push(arguments) };
  })(window, document, 'amazon_connect', '33da840d-38e7-4b00-8265-84100c4f4978');
  amazon_connect('styles', { iconType: 'CHAT', openChat: { color: '#ffffff', backgroundColor: '#00ACDF' }, closeChat: { color: '#ffffff', backgroundColor: '#00ACDF'} });
  amazon_connect('snippetId', 'QVFJREFIaUpYdjhaUmd2VmlOeXhuZFo4OWJTanhLR3pJYStHc1BvQms1ZnNIczNJNEFGN1JpWHg4Q2p4YmhYRUdkUVoxTTMzQUFBQWJqQnNCZ2txaGtpRzl3MEJCd2FnWHpCZEFnRUFNRmdHQ1NxR1NJYjNEUUVIQVRBZUJnbGdoa2dCWlFNRUFTNHdFUVFNdmZhWTJ2c2wwRThFVFhuNUFnRVFnQ3NYRk05VW1TY2MvcnArejVLTjg0d25tMTV5L3VNcFg0ekZzUldmcFJNSTBjOEFNL1VJamM2Z0FBQ0E6OjZlTmEzZm9PdVhGM1d3WjlJM2hzajAzb2FTYUNjWEp3VXZkQUpSeWZNZEl3K3RBa0ROVEVlbDFIZURocFZDSTJ0WnRKTmRYVnJISm5MUzNadjZnTVh1ZHIwRzFnSGl6aXRzU0VWaWh4QmEzTGdPL3FEQzh1bnYraUlSM2p5QjlYbFFyMmhlZkVsRUVXQUhYbWw3anpnYWk5bTZ5eU5zUT0=');
  amazon_connect('supportedMessagingContentTypes', [ 'text/plain', 'text/markdown', 'application/vnd.amazonaws.connect.message.interactive', 'application/vnd.amazonaws.connect.message.interactive.response' ]);