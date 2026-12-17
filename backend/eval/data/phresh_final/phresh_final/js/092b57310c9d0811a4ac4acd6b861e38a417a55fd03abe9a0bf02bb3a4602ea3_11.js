//<![CDATA[

    new tab("#stock_ranking_mini");
    $('#stock_ranking_mini ul li').on('click', function(e) {
      var rankType = this.dataset.rank;
      if (!rankType) return;
      var url = '/stock/ranking?type='+ rankType +'&market=all&industry=all';
      var rankName = this.textContent + 'ランキングへ'
      $('.l-section_foot.stock_ranking_mini_footer a').attr('href', url);
      $('.l-section_foot.stock_ranking_mini_footer a').html(rankName);
    })

//]]>