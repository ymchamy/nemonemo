jQuery(function($) { 

        //记录页面访问次数
        $.ajax({
            type: 'GET',
            url: '/ajax.php?action=add_user_pv',
            success: function(res){}
        });
    
 });