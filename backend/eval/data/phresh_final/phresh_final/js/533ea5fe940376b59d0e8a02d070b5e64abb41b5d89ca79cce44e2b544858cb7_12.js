function comiis_copyThreadUrl(obj, bbname) {
bbname = bbname || SITEURL;
setCopy($('thread_subject').innerHTML.replace(/&amp;/g, '&') + '\n' + obj.href + '\n' + 'From: '+bbname+'' + '\n', 'Link copied successfully');
return false;
}