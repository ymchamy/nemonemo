$(document).ready(function(){
      function hideEmptyReviews(){
        let reviews = $("[data-bv-show=inline_rating] .bv_main_container .bv_text");
        reviews.each(function(indx, review){
          if(review.textContent == "(0)"){
            console.log(review.closest(".bv-start-rating-widget"));
            review.closest(".bv-start-rating-widget").classList.add("hide");
          }
        });
      }
      hideEmptyReviews();
      setTimeout(hideEmptyReviews, 5000);
    });