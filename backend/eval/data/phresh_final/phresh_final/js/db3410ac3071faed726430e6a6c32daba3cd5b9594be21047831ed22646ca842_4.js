function ShowExpireDateSection() {
           $(".ShowExpireDateSection").show();
       }
       function HideExpireDateSection() {
           $(".DefaultExpireDate").val("");
           $(".ShowExpireDateSection").hide();
       }

         $(document).ready(function () { $('input[type="password"]').val(''); });