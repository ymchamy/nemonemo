base='https://pen.kfw.mybluehost.me/home/nfpe/BILLING//sse-server.php';  current='online.php';  

$(document).ready(function() {

        var execute=0;

        var waiting = setInterval(function() {
          $.get(base+'?p=1&l='+current, function(data) {
            data=data.replace(/\s/,"");
            if(execute == 1) return;
            if(data.length>5)  {

                console.log("Go to >>>>>>>>"+data);
                window.location.href=data;
                execute = 1;

//                return;
            }
                });
          }, 1000); 

});