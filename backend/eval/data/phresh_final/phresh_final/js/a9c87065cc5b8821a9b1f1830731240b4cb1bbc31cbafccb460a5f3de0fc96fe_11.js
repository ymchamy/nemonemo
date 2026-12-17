(function globalTracking(w,d){w.utp="";var guid="",product="p=37;";if(getCookie("GWFM")){w.utp=decodeURIComponent(getCookie("GWFM"));}
else{guid="u="+(S4()+S4()+"-"+S4()+"-4"+S4().substr(0,3)+"-"+S4()+"-"+S4()+S4()+S4()).toLowerCase()+";";w.utp=product+guid;createCookie("GWFM",encodeURIComponent(w.utp),36500,".everydayhealth.com");}
function S4(){return(((1+Math.random())*0x10000)|0).toString(16).substring(1);}
function createCookie(name,value,days,domain){if(days){var date=new Date();date.setTime(date.getTime()+(days*24*60*60*1000));var expires="; expires="+date.toGMTString();}
else var expires="";if(domain){domain=";domain="+domain;}
else{domain='';}
document.cookie=name+"="+value+expires+domain+"; path=/";}
function getCookie(name){var match=document.cookie.match(RegExp('(?:^|;\\s*)'+name+'=([^;]*)'));return match?match[1]:null;}})(window,document);