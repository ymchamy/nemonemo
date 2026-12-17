const myParams = getAllParms(), pipe = '|';
function getAllParms(){
  let obj = Object.fromEntries(new URLSearchParams(location.search.replace(/amp;/g,'').replace(/%3F/g,'')));
  let obj2 = {};
  for (const key in obj)
    obj2[key.toLowerCase()] = obj[key];
  return obj2;
}
function getParam(key){
  return myParams.hasOwnProperty(key)?myParams[key]:'';
}
////Get lang
function getLanguage(){
  let lanDic = {
    '/es/': 'Spanish',
    '/gu/': 'Gujarati',
    '/ht/': 'Haitian',
    '/ko/': 'Korean',
    '/zh-hans/': 'Chinese',
    '/pt-pt/': 'Portuguese',
    '/ru/': 'Russian',
    '/ar/': 'Arabic'
  }
  let pN = location.pathname;
  let allLangs = Object.keys(lanDic);
  for (lang of allLangs)
    if (pN.includes(lang))
      return lanDic[lang];
  return 'English';
}
///Math
function rounded(val){
  return Math.round(val);
}
///Utilities
function urlWithoutWWW(url){
 return (url.startsWith('www.')?url.substring(4, url.length):url);
}
///Performance Tracking
var executionStartTime, executionEndTime;
///Functions and variables related to Domain and Date checking - Pixel rules 
var todayDateString = new Date().toISOString().slice(0,10);
function passDomainAndDate(dmn, dateStr){
  return passDomain(dmn) && passDate(dateStr);
}
function passDomain(dmn){
  return _satellite.getVar('Domain').indexOf(dmn) > -1;
}
function passDate(dateStr){
  return todayDateString <= dateStr;
}
function getDE(dE){
  return _satellite.getVar(dE);
}
function trimmedLowerCase(input){
  return input.trim().toLowerCase();
}
function customPageName(){
  return getDE('Medicaid_country') + ':' 
	+ getDE('Medicaid_language') + ':' 
	+ getDE('Medicaid_devicetype') + ':' 
	+ getDE('Medicaid_SiteIdentifier') + ':' 
	+ getDE('Medicaid_pageName');
}
///Load script async
function loadScriptAsync(url, async=true, where='head') {
  var script = document.createElement('script');
  script.src = url;
  script.async = async;
  document.getElementsByTagName(where)[0].appendChild(script);
  return getPromise(url, script);
}
function getPromise(url, script) {
  return new Promise(function(resolve, reject) {
    script.onload = function() {resolve(script)};
    script.onerror = function() {reject(new Error('Failed to load script ' + url))};
  });
}
/// All Pixel Rules
function retrieveConditionBased(rules){
  var curArr = new Array();
  for (var key in rules)
    if (_satellite.getVar(key))
      curArr = curArr.concat(rules[key].rules);
  return curArr;
}
function retrieveDomainBased(rules){
  return retrieveRulesForKey('DomainOnly', rules).concat(retrieveRulesForKey('SubDomainOnly', rules), 
                                                         retrieveRulesForKey('DomainWithTopLevel', rules), retrieveRulesForKey('DomainInFull', rules));
}
function retrieveRulesForKey(key, rules){
  var obj = rules[_satellite.getVar(key)];
  return (typeof obj !== 'undefined' && typeof obj.rules !== 'undefined')?obj.rules:[];
}
function arrayOfUniqueRules(inArr){
  return (inArr.length < 2)?inArr:[...new Set(inArr)];
  /*
  if (inArr.length < 2)
    return inArr;
  var aSet = new Set(inArr);
  var outArr = [];
  for (var it = aSet.values(), val= null; val = it.next().value;)
    outArr.push(val);
  return outArr;
*/
}
/// Other Global Functions
var executionStartTime = 0;
function getDicOfCookies(){
  var cookies = document.cookie.split('; '), rv = {};
  for (var i = 0; i < cookies.length; ++i){
    arr = cookies[i].split('=');
	rv[arr[0]] = arr[1];
  }
  return rv;
}
function getCookieVal(name){
  var val = cD[name];
  return val == null?'':val;
}