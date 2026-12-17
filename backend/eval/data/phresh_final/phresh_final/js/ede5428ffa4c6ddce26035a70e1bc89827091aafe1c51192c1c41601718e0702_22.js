$(function(){
        var switch_8793028 = 2;
        var blockTab_8793028 = $('#block_collection_tab_8793028');
        blockTab_8793028.find('.block_collection_product_tab_title').children('a').first().addClass('on');
        blockTab_8793028.find('.block_collection_product_tab_items_content').first().addClass('on');
        if(switch_8793028 == '1'){
            blockTab_8793028.find('.block_collection_product_tab_title').children('a').click(function(){
                var _index = $(this).index();
                $(this).addClass('on').siblings('a').removeClass('on');
                //blockTab_8793028.find('.block_collection_product_tab_items_content').eq(_index).show().siblings().hide();
                blockTab_8793028.find('.block_collection_product_tab_items_content').eq(_index).addClass('on').siblings().removeClass('on')
                productSize(blockTab_8793028.find('.block_collection_product_tab_items_content').eq(_index).find(".product_img"));
            })
        }else{
            blockTab_8793028.find('.block_collection_product_tab_title').children('a').hover(function(){
                var _index = $(this).index();
                $(this).addClass('on').siblings('a').removeClass('on');
                //blockTab_8793028.find('.block_collection_product_tab_items_content').eq(_index).show().siblings().hide();
                blockTab_8793028.find('.block_collection_product_tab_items_content').eq(_index).addClass('on').siblings().removeClass('on')
                productSize(blockTab_8793028.find('.block_collection_product_tab_items_content').eq(_index).find(".product_img"));


            })
        }
        
    })