(function(i,s,o,g,r,a,m){i['GoogleAnalyticsObject']=r;i[r]=i[r]||function(){
    (i[r].q=i[r].q||[]).push(arguments)},i[r].l=1*new Date();a=s.createElement(o),
    m=s.getElementsByTagName(o)[0];a.async=1;a.src=g;m.parentNode.insertBefore(a,m)
    })(window,document,'script','//www.google-analytics.com/analytics.js','ga');
 
ga('create', 'UA-9081872-9', 'silversolutionusa.com');
ga('send', 'pageview');
   setTimeout("ga('send','event','adjusted bounce rate','page visit 45 seconds or more')",45000);
 
ga('require', 'ecommerce', 'ecommerce.js');
 
function trackEcommerce() {
this._addTrans = addTrans;
this._addItem = addItems;
this._trackTrans = trackTrans;
}
function addTrans(orderID,store,total,tax,shipping,city,state,country) {
    ga('ecommerce:addTransaction', {
    'id': orderID,
    'affiliation': store,
    'revenue': total,
    'tax': tax,
    'shipping': shipping,
    'city': city,
    'state': state,
    'country': country
});
}
function addItems(orderID,sku,product,variation,price,qty) {
    ga('ecommerce:addItem', {
    'id': orderID,
    'sku': sku,
    'name': product,
    'category': variation,
    'price': price,
    'quantity': qty
});
}
function trackTrans() {
        ga('ecommerce:send');
}
var pageTracker = new trackEcommerce();