DOMReady( function(){
    if( document.getElementById('accountmenulink') ){
      document.getElementById('accountmenulink').addEventListener( 'click', () => {
        if( document.getElementById('accountmenu') ){
          if( document.getElementById('accountmenu').classList.contains('open') ){
            document.getElementById('accountmenu').classList.remove('open');
          } else {
            document.getElementById('accountmenu').classList.add('open');
          }
        }
      });
    }
  });