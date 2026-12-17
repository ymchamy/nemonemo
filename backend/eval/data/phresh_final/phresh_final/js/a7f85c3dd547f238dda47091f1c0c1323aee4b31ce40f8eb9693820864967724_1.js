$(".menuBtn").click(function(){
                    $(this).toggleClass("bui-button--active");
                    $(this).parent().toggleClass("bui-dropdown--active");
                  })