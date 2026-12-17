$(document).ready(function(){
        $( ".test_btn" ).click(function() {
        $('#question').removeClass('fade');
        $('.question_modal').css('display','block');
        });
        
        $('.close_btn').click(function(){
            $('#question').addClass('fade');
        $('.question_modal').css('display','none');
        })
           $('.done_btn').click(function(){
            $('#question').addClass('fade');
        $('.modal').css('display','none');
        })
    });