var accesstoken;
    function LoadFeeds(data) {
        //alert(data.length);
        $('#InstagramHolder').empty();
        for (var i = 0; i < 4 ; i++) {
            var url = (data[i].media_type == "VIDEO" ? data[i].thumbnail_url : data[i].media_url)
            $('#InstagramHolder').append(`<a href='${data[i].permalink}' target='_blank'><img src="${url}" alt="Landmark Group" class="grid_12 aspect_ratio_1" /></a>`);
        }
    }


    $.ajax({
        url: "https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=IGQWRPOTluY0E2V0U3cFNxQTc3SVQzcG0tWUI3NjVQT0MzWVlvUFJkTmtCTGpwY2pYWTJVc3h1V0xET1BXU3h4RGg2R1k3cVlBRm0zdzRoQ3hvaWpES0ItSGFZAc1A2dVM3SUROdEhlTGNWdwZDZD",
        async: false,
        success: function (data) {
            accesstoken = data.access_token;
        }
    });


    $.ajax({
        url: 'https://graph.instagram.com/me/media?fields=id,media_type,thumbnail_url,caption,permalink,media_url&access_token=' + accesstoken,
        dataType: "jsonp",
        success: function (data) {
            LoadFeeds(data.data);
        }
    });