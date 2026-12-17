require(['jquery'], function($){
      $(document).ready( function() {
        $(document).on('click', "#read_less", function () {
            $("#truncktxt").html($("#hidden_cat_less" ).html()+' ... ');
            $("#read_less").html('<strong>read more</strong>');
            $( "#read_less" ).attr('id', 'read_more')
        });
        $(document).on('click', "#read_more", function () {
            $("#truncktxt").html($("#hidden_cat" ).html());
            $("#read_more").html('<strong>read less</strong>');
            $("#read_more").addClass('txt-underline');
            $( "#read_more" ).attr('id', 'read_less')
        });

      });
    });