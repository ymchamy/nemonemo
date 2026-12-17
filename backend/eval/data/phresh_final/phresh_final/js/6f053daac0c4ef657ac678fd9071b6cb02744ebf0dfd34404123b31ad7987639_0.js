window.addEventListener('load', function() {
 function createWidget() { 
document.querySelector('.captcha-wrapper').style.display = 'block';
const widgetElement = document.querySelector("#my-widget");
widgetElement.style.color = "#111111";
widgetElement.style.background = 'inherit';
const myCustomWidget = new friendlyChallenge.WidgetInstance(widgetElement, {
   startMode: "auto",
   puzzleEndpoint: "https://eu-api.friendlycaptcha.eu/api/v1/puzzle,https://api.friendlycaptcha.com/api/v1/puzzle",
   sitekey: "FCMU7SKGA03JKCHQ",
   startedCallback: function () { document.querySelector(".frc-banner a").style.color = "#111111"},   doneCallback: function (solutionString) { setFriendlyCaptchaSolution(solutionString); window.friendlyCaptchaSolution = solutionString; },
   language: 'de'
})
 }
if ($('.input-username').val()) {createWidget();} else { $('.input-username').one('input', createWidget);} 
});