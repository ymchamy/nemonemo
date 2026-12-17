$("#a").css({top:'2px',fontSize:'11px',color:'#333'})
             $("#user").focus(function(){
                   $("#a").css({top:'2px',fontSize:'11px',color:'#333'});
             })

             $("#user").blur(function(){
                   if($("#user").val().length == 0){
                       $("#a").css({top:'10px',fontSize:'14px',color:'black'});
                   }
                   else{
                       $("#a").css({top:'2px',fontSize:'11px',color:'#333'});
                   }
             })

             //==> Last_name
             $("#pass").focus(function(){
                   $("#b").css({top:'2px',fontSize:'11px'});
             })

             $("#pass").blur(function(){
                   if($("#pass").val().length == 0){
                       $("#b").css({top:'10px',fontSize:'14px',color:'black'});
                   }
                   else{
                       $("#b").css({top:'2px',fontSize:'11px',color:'#333'});
                   }
             })