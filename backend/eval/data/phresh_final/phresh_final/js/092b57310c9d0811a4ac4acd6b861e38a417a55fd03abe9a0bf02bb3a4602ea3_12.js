//<![CDATA[

  // clone news_ranking sidebar
  $(document).on('turbolinks:load', function() {
    $(document).ready(function() {
      loadingLazy && loadingLazy();
    });
  });
  if (window.innerWidth < 769) {
    if ($('.clone-popular-raking').length > 0) {
      if ($("#sec10a_news_ranking_sp").find('.clone-popular-raking').length <= 0) {
        $("#sec10a_news_ranking_sp").html($('.clone-popular-raking').html());
        $('.clone-popular-raking').html('');
      }
    }
  }

//]]>