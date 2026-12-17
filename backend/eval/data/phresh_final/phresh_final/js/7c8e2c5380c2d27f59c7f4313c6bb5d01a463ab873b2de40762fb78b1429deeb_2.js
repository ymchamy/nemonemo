var USER_IS_AUTHENTICATED = false;
            String.prototype.endsWith = function(suffix) {
                return this.indexOf(suffix, this.length - suffix.length) !== -1;
            };
            function triggerChangePasswordFor(email, successCallback, errorCallback) {
                $.post('/links/api/password-reset/', {email: email}).done(successCallback).fail(errorCallback);
            }
            function csrfSafeMethod(method) {
                return (/^(GET|HEAD|OPTIONS|TRACE)$/.test(method));
            }
            $.ajaxSetup({
                beforeSend: function(xhr, settings) {
                    var token = $.cookie('csrftoken');
                    if (!token) {
                        token = $('input[name="csrfmiddlewaretoken"]').attr('value');
                    }
                    if (!csrfSafeMethod(settings.type) && !this.crossDomain) {
                        xhr.setRequestHeader("X-CSRFToken", token);
                    }
                }
            });