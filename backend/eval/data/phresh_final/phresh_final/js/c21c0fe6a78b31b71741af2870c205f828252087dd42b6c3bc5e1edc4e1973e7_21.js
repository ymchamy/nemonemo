jQuery(document).on('gform_post_render', function(){
            /* apply only to a textarea with a class of gf_readonly */
            jQuery(".gf_readonly input[type=text]").attr("readonly","readonly");
        });