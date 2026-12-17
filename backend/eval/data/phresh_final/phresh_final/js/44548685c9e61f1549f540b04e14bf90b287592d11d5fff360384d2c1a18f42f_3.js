$(document).ready(function() {
    $('.saves').on('click', function() {

       
        // var fname = $('#fname').val();
        // console.log(fname);
        // var lname = $('#lname').val();
        // console.log(lname);
        // var phone = $('#phone').val();
        // console.log(phone);
        // var email = $('#email').val();
        // console.log(email);
        
        var fname = '';
        var lname = '';
        var phone = '';
        var email = '';
        
                var survey_action = 'survey';
        // if(fname!="" && lname!="" && phone!="" && email!=""){
            // $(".saves").attr("disabled",false);
            $.ajax({
                url: "https://travelhealthpro.org.uk/includes/survey.php",
                type: "POST",
                data: {
                                        fname:fname,
                    lname:lname,
                    phone:phone,
                    email:email,
                    survey_action:survey_action          
                },
                cache: false,
                success: function(data){
                    // alert(data);
                    // var survey_url = $('#survey_thankyou_link').val();
                    // console.log(survey_url);
                    // window.location.href = survey_url;
                    //  $("#question").removeClass('show');
                    // alert("Successfully Submitted"+data);
                }
            });
        // }
        // else{
        //     alert('Please fill all the field !');
        // }
    });
});