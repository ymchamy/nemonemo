$(document).ready(function(){
            $(".bh-photo-grid-item").click(function(){
              $(".bh-photo-modal-backdrop").addClass("opened");
              $(".bh-photo-modal--side-panel").addClass("opened");
              $(".gallery-side-reviews-wrapper").addClass("open");
              
              return false;
            })

            $(".bh-photo-modal-close").click(function(){
              $(".bh-photo-modal-backdrop").removeClass("opened");
              $(".bh-photo-modal--side-panel").removeClass("opened");
              $(".gallery-side-reviews-wrapper").removeClass("open");
              
              return false;
            })
          })