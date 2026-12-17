(function () {
    var xmlHttp = new XMLHttpRequest();

    xmlHttp.open('POST', 'https://bes.gcp.data.bigcommerce.com/nobot');
    xmlHttp.setRequestHeader('Content-Type', 'application/json');
    xmlHttp.send('{"store_id":"34563","timezone_offset":"-5.0","timestamp":"2025-09-25T04:06:35.09455000Z","visit_id":"5ee19c38-206b-4294-8cdf-bffee434ac24","channel_id":1}');
})();