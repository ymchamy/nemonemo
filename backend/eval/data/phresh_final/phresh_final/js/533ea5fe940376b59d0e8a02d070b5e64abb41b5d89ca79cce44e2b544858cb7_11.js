function succeedhandle_followmod(url, msg, values) {
var fObj = $('followmod_'+values['fuid']);
if(values['type'] == 'add') {
fObj.innerHTML = 'Following';
fObj.href = 'home.php?mod=spacecp&ac=follow&op=del&fuid='+values['fuid'];
} else if(values['type'] == 'del') {
fObj.innerHTML = '+ Follow';
fObj.href = 'home.php?mod=spacecp&ac=follow&op=add&hash=51b711de&fuid='+values['fuid'];
}
}
fixed_avatar([14505], 1);