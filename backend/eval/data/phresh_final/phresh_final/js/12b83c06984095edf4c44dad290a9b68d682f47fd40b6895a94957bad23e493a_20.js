require([
    'jquery',
    'mage/mage'
], function($){

    var dataForm = $('#form-register-validate');
    var ignore = null;

    dataForm.mage('validation', {        ignore: ignore ? ':hidden:not(' + ignore + ')' : ':hidden'    }).find('input:text').attr('autocomplete', 'off');
    dataForm.submit(function () {
        $(this).find(':submit').attr('disabled', 'disabled');
    });
    dataForm.bind("invalid-form.validate", function () {
        $(this).find(':submit').prop('disabled', false);
    });

});