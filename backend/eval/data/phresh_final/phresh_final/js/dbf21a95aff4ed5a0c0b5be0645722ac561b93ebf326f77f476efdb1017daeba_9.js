{
 let f=document.getElementsByTagName('script')[0];
 let j=document.createElement('script');
 j.id='Cookiebot';
 j.type = 'text/javascript';
 j.async=true;
 j.src='//consent.cookiebot.com/uc.js?framework=IAB';
 j.setAttribute('data-cbid','00ae6450-d500-49cb-bfda-fff9a3c48aa0');
 f.parentNode.insertBefore(j,f);
}