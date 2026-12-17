//<![CDATA[


  var trackload = 0;
//  var clipItems = {};
  var code = '316A';
  getStockYutaiClips();

  function getStockYutaiClips() {
  const cfg = {
    direct_render: false,
    html_id: "stock-yutai-clips",
    action: "/stock/yutai_clips",
    partial_path: "stock/timeline/yutai_clips"
  }
  $('.no-clips').hide();
  $.ajax({
    method: 'GET',
    url: cfg.action,
    htmlID: cfg.html_id,
    data: {
      id: code,
      cfg: cfg,
    },
    success: function(res){
      $("#stock-yutai-clips").html(res);
    },
    complete: function () {
      if ($('.stock-yutai-clip').length) {
        $('.no-clips').hide();
      } else {
        $('.no-clips').show();
      }
      $('#loader-icon').hide();
    }
  });
}

//]]>