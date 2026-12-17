document.addEventListener('DOMContentLoaded', (event) => {
        $(".product_view").on("click",quickview);
        $('html,body').find('img[data-src]').each(function(){
            addLazyImages($(this))
        })
        

    })