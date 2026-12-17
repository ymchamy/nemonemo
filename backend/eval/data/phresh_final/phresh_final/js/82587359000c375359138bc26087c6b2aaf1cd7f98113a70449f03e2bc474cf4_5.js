function validateRecaptcha() {
                                if ($("input[type='checkbox'].checkBoxRequired:not(:checked):visible").length === 0) {
                                    $('#formContinue').prop('disabled', false);
                                } else {
                                    $('#formContinue').prop('disabled', true);
                                }
                            }
                            function reValidateRecaptcha() { 
                                if ($("input[type='checkbox'].checkBoxRequired:not(:checked):visible").length === 0) {
                                    $('#formContinue').prop('disabled', false);
                                } else {
                                    $('#formContinue').prop('disabled', true);
                                }
                                }