moi.setHeadMenu({
        parent:".default-header-menu",
        child:".nav-li",
        moreClass:".more-menu",
        logoSrc:"",
        onMore:function(){
          $('.mobile_menu').addClass('mobile_menu_on')
        }
      })
	$(function(){
    $('.mobile_nav-item').click(function(){
      $(this).siblings(".child_mobile_nav").slideToggle()
      if($(this).hasClass('mobile_nav-item-open')){
        $(this).removeClass('mobile_nav-item-open')
      }else{
        $(this).addClass('mobile_nav-item-open')
      }
		})

    $('.mobile_currency_text').on('click',function(e) {
      e.stopPropagation();
      $(this).parent().addClass('open')
    })
    $('.mobile_currency_list').on('click',function(e) {
      e.stopPropagation();
    })
    $(".web-currency").click(function(){
      currencyPath($(this).data("type"))
    })
    $(".mobile_web-currency").click(function(){
      currencyPath($(this).data("type"))
    })
    
    $('.mobile_menu .mobile_mask').on('click',function(e) {
      e.stopPropagation();
      $('.mobile_currency_text_wrap').removeClass('open');
    })

   
    

    function currencyPath(val){
      const currency = moi.getUrlParam('currency');
      if(currency || location.href.indexOf('theme_id') > -1){
        location.href = moi.changeURLArg(location.href,"currency",val)
      }
      else{
        location.href = moi.addURLParam(location.href,"currency",val)
      }
    }
    
   
    
		$('.saerch_icon').click(function(e){
                e.stopPropagation();

      if($('.pop_search').hasClass('pop_search_on')){
        $('.pop_search').removeClass('pop_search_on');
      }else{
        $('.pop_search').addClass('pop_search_on');
      }
			
		})

    $('.pop_search').click(function (e) {
                e.stopPropagation();
              });

    $(document).click(function () {
      if($('.pop_search').hasClass('pop_search_on')){
        $('.pop_search').removeClass('pop_search_on');
      }
      $('.mobile_currency_text_wrap').removeClass('open')
    });
		
		$('.mobile_menu_icon').click(function(){
      if($('.mobile_menu').hasClass("mobile_menu_on")){
			$('.mobile_menu').removeClass('mobile_menu_on')

        return 
      }
			$('.mobile_menu').addClass('mobile_menu_on')
		})
		$('.mobile_menu_close,.mobile_menu>.mobile_mask').click(function(){
			$('.mobile_menu').removeClass('mobile_menu_on')
		})

    $('.mobile_menu-clear').click(function(){
			$('.mobile_menu').removeClass('mobile_menu_on')
		})


		$('#cart_icon').click(function(){
      window.showMiniCart();
		})
    $('.minicart .close_btn').click(function(){
			$('.minicart').removeClass('minicart_on');
		})
		$('.minicart').click(function(){
			$('.minicart').removeClass('minicart_on');
		})
		$('.minicart_wrapper').click(function(e){
			e.stopPropagation();
		})
		addCartNum();



	})