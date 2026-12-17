var maxPageNum = '2';
    var screenGrab = $.parseJSON(false);
    var saveProgress = $.parseJSON(false);
    var validateMSISDNWith2FAOnChange = $.parseJSON(false);
    var validateEmailIfExists = $.parseJSON(false);
    var isWidget = $.parseJSON(false);
    var hasCustomAnalytics = true;
    var uniqueID = 1;
    var hasRecaptcha= true


    var _pc = ["ca"];
    var _oc = [];

    var mobilePhoneInputs = $(".mobilePhone");
    var terminalOptions = [];
    var cbText = 'Continue';
    var sbText = 'Submit';
    var startTime = new Date();
    var haveSent2faCode = false;
    var haveSentOTPCode = false;
    var has2fa = $('.2fa-input').length > 0;
    var hasEmailOTP = $('.otp-input').length > 0;
    var hasEmail = $("input[data-pid='2']").length > 0;
    var hasMobile = $("input[data-pid='7']").length > 0;
    var lastCheckedEmail = hasEmail && $("input[data-pid='2']").val().length ? $("input[data-pid='2']").val() : '';
    var lastCheckedMobile = hasMobile && $("input[data-pid='7']").val().length ? $("input[data-pid='7']").val() : '';

    var checkSubID= 'isNull';
    var _authSubID = checkSubID == "notNull" ? parseInt('') : null;

    function formExtendSession() {
            $.ajax({ type:"GET",url: "/session/extend"});
    }

    function emailChecked() { 
        return !hasEmail || lastCheckedEmail != '' && lastCheckedEmail == $("input[data-pid='2']").val();
    }
    function mobileChecked() { 
        return !hasMobile|| lastCheckedMobile != '' && lastCheckedMobile == window.intlTelInput.getInstance($("input[data-pid='7']")[0]).getNumber();
    }

    // Turn off submit on "Enter" key
    $('form').bind('keypress', function (e) {
        if (e.keyCode === 13) {
            e.preventDefault();
        }
    });

    $('input, textarea').blur(function() {
        recordInputComplete($(this), 'Get Job Alerts', true);
        formExtendSession();
    });

    $('select').change(function() {
        recordInputComplete($(this), 'Get Job Alerts', true);
        formExtendSession();
    });

    function removeValErrs(elem) {
        $(elem).removeClass("error");
        var c = $(elem).closest('.questionContainer');
        c.find('label.error').hide();

        if ($(elem).is('select')) {
            var s = c.find("div.dk-selected");
            $(s).removeClass("error");
        }
    }

    $('.mobilePhone').keydown(function() {
        var mobileInput = $(this);
        var mcontainer = mobileInput.closest('.mobileContainer');
        mobileInput.removeClass("error");
        mcontainer.find('#mobileError-msg').addClass("hide");
        mcontainer.find('#mobileUnavailable-msg').addClass("hide");
        mcontainer.find('#mobileError-msg').addClass("hide");
    });

    function checkMobile(n) {
        var result = false;
        try {
            $.ajax({
                type: "POST",
                cache: false,
                url: '/register/checkphone',
                data: { phoneNumber: n},
                success: function(data) {
                    if (!data) {
                        result = false;
                    } else {
                        result = true;
                    }
                },
                error: function(a) {
                    result = false;
                }
            });
        } catch (ex) {
            result = false;
        }
        return result;
    }

    function findParentElement(id) {
        var x;
        Object.keys(elementDependencies).some(function(key, index) {
            if ($.inArray(id, elementDependencies[key]) > -1) {
                x = key;
                return true;
            }
        });
        return x;
    }

    function moveToNextPage(currentPage, complete, redirect, redirectUrl) {
        var redirect = redirect || false;
        var redirectUrl = redirectUrl || "";

        var needsToScroll;
        var top_of_screen = $(window).scrollTop();
        var bottom_of_screen = top_of_screen + $(window).innerHeight();
        var top_of_element = $("form").offset().top;

        if ((bottom_of_screen > top_of_element) && (top_of_screen < top_of_element + 100)){
            needsToScroll = false;
        } else {
            needsToScroll = true;
        }

        $('div.page:visible').hide();
        $('div.page[data-pageNum=' + (currentPage + 1) + ']').show();
        $('div.pageHeader:visible').hide();
        $('div.pageHeader[data-pageNum=' + (currentPage + 1) + ']').show();
        $('#backBtnContainer').show();
        if (needsToScroll) {
            window.scroll(0, 0);
        }

        if (complete) {
            $('#formContinue').hide();

            if (redirect && redirectUrl != "") {
                setTimeout(function() {
                        window.location.href = redirectUrl;
                    },
                    parseInt(2500));
            }

        } else {
            setContinueBtnText();
        }


        sendAnalytics('Move Forward','Form', 'Forward to page: ' + (currentPage + 1), hasCustomAnalytics);

    };

    function validateMultiSelect(e, v) {
        var el = $(e).closest(".questionContainer");
        if (!v) {
            $(el).find(".k-widget.k-multiselect").addClass("error").removeClass("valid");
        } else {
            $(el).find(".k-widget.k-multiselect").removeClass("error").addClass("valid");
        }
    }

    function validateForm() {
        var inputsChecked = emailChecked() && mobileChecked()
        var formValid = $("#genericForm").valid() && inputsChecked;

        //var mobilesValid = true;
        //mobilePhoneInputs.each(function() {
        //    if ($(this).val().length > 0) {
        //        if(!$(this).intlTelInput("isValidNumber")) {
        //            mobilesValid = false;
        //        }
        //    } else {
        //        mobilesValid = false;
        //    }
        //    //if($(this).attr("id") == "mobile") {
        //    //    mobilesValid = $(this).valid();
        //    //}
        //});

        var multiSelectValid = true;
        $(".CandidateProfileForm select[multiple]:visible").each(function() {
            var min = $(this).data('mincount');
            var max = $(this).data('maxcount');
            validateMultiSelect($(this), true);
            if (min && $(this).val() && $(this).val().length < min) {
                multiSelectValid = false;
                $(this).siblings('span.info').html('<span class="warn">Please select a minimum of ' + min + ' options.</span>');
                validateMultiSelect($(this), false);
            } else if (max && $(this).val() && $(this).val().length > max) {
                multiSelectValid = false;
                $(this).siblings('span.info').html('<span class="warn">Please select a maximum of ' + max + ' options.</span>');
                validateMultiSelect($(this), false);
            } else if ($(this).prop('required') && $(this).val() == null) {
                multiSelectValid = false;
                validateMultiSelect($(this), false);
            } else {
                //last_valid_selection = $(this).val();
                //$(this).siblings('span.info').empty();
            }
        });

        $(".CandidateProfileForm select:not([multiple='true'])").each(function() {
            if ($(this).is(':visible') && $(this).hasClass('required')) {
                var c = $(this).closest('.questionContainer');
                var s = c.find("div.dk-selected");
                if ($(this).val() == "") {
                    $(s).addClass("error");
                } else {
                    $(s).removeClass("error");
                }
            }
        });

        var filesValid = true;

        $('.k-upload-button:visible + input').each(function() {
            var id = $(this).attr('data-formelementID');

            if ($.inArray(id, requiredAttachments) > -1) {
                if (!$(this).closest('.k-upload').find('.k-file-success').length > 0) {
                    filesValid = false;

                    $(this).closest('.uploadWrapper').addClass('input-validation-error');

                    var errorId = id + '-error';
                    var msg = 'This attachment is required';
                    var label = $('<label id="' + errorId + '" style="display: block;">' + msg + '</label>');
                    resumeErrorList.push({
                        message: msg,
                        element: $(this)
                    })
                    $($(this).closest('.row').find('.attachmentErrors')[0]).append(
                        $('<div/>', { 'class': 'attachment-error' }).append(label));
                } else {
                    $(this).closest('.uploadWrapper').removeClass('input-validation-error');
                }
            }
        });

        return formValid && multiSelectValid && filesValid;
    }

    /************************************************************************************
    * Show/Hide elements (i.e. questions) which are dependent on the given select/radio/checkbox
    ************************************************************************************/
    function applySelectRadioDependency(elem, auto) {
        var id = elem.find("option:selected, input:checked, input[type=checkbox]:checked").data("optionid");
        var uncheckedId = elem.find("option:not(:selected), input:not(:checked), input[type=checkbox]:not(:checked)").data("optionid");

        if (elem.is(':checkbox:checked')) {
            id = elem.data("optionid");
        }
        var eId = elem.data("elementid");

        //hide any elements hanging around after previous reveals
        var groupItem = elem.closest('.formGroupItem');
        if (groupItem.length > 0) {
            groupItem.find("[data-parent='" + eId + "']").hide();
        } else {
            $("[data-parent='" + eId + "']").hide();
        }

        var elementsToShow = [];
        var elementsToHide = [];

        var sectionsToShow = [];
        var sectionsToHide = [];

        // Show/Hide questions dependent on the specific option
        elem.children('option:not(:selected), input:not(:checked)').each(function() {
            var unselectedId = $(this).data("optionid");

            // We want to hide any elements related to unselected options
            if (questionElementDependencies[unselectedId]) {
                $(questionElementDependencies[unselectedId]).each(function(x, v) {
                    elementsToHide.push(v);
                });
            }

            // We want to show any elements negatively related to unselected options
            if (negativeQuestionElementDependencies[unselectedId]) {
                $(negativeQuestionElementDependencies[unselectedId]).each(function(x, v) {
                    elementsToShow.push(v);
                });
            }

            // We want to hide any sections related to unselected options
            if (questionSectionDependencies[unselectedId]) {
                $(questionSectionDependencies[unselectedId]).each(function(x, v) {
                    sectionsToHide.push(v);
                });
            }

            // We want to show any sections negatively related to unselected options
            if (negativeQuestionSectionDependencies[unselectedId]) {
                $(negativeQuestionSectionDependencies[unselectedId]).each(function(x, v) {
                    sectionsToShow.push(v);
                });
            }
        });

        // Show questions dependent on the selected option
        if (questionElementDependencies[id]) {
            $(questionElementDependencies[id]).each(function(x, v) {
                elementsToShow.push(v);
            });
        }

        // We want to hide any elements negatively related to selected option
        if (negativeQuestionElementDependencies[id]) {
            $(negativeQuestionElementDependencies[id]).each(function(x, v) {
                elementsToHide.push(v);
            });
        }
        if (!auto) {
            //if the "elem's" been *unchecked* and is in a negative dependency list, it means we want to SHOW the dependent element
            //e.g. a confirmation checkbox
            if (negativeQuestionElementDependencies[uncheckedId]) {
                $(negativeQuestionElementDependencies[uncheckedId]).each(function(x, v) {
                    elementsToShow.push(v);
                });
            }
        }

        // Show sections dependent on the selected option
        if (questionSectionDependencies[id] ) {
            // We want to hide any sections negaitvely related to selected option
            $(questionSectionDependencies[id]).each(function(x, v) {
                sectionsToShow.push(v);
            });
        }

        // Hide sections negatively dependent on the selected option
        if (negativeQuestionSectionDependencies[id] ) {
            $(negativeQuestionSectionDependencies[id]).each(function(x, v) {
                sectionsToHide.push(v);
            });
        }

        $(elementsToHide).each(function(x, v) {

            if ($.inArray(v, elementsToShow) !== 0) {

                var matchedEl = $("[data-elementid='" + v + "']");
                if (groupItem.length > 0) {
                    matchedEl = groupItem.find("[data-elementid='" + v + "']");
                }
                matchedEl.prop('disabled', true);

                if (matchedEl.val()) {
                    matchedEl.val("");
                    if (matchedEl.is("select")) {
                        matchedEl.dropkick("refresh", true);
                    }
                }

                matchedEl.closest('.questionContainer, .form-text').hide();

                var revealedEls = $("[data-parent='" + v + "']");
                if (groupItem) {
                    revealedEls = groupItem.find("[data-parent='" + v + "']");
                }
                revealedEls.hide();

                $(revealedEls).each(function() {
                    $(this).find('input, select').each(function() {
                        clearRevealElements($(this));
                    });
                });

                //deselect/empty any inputs to hide secondary dependent options and enable user to reselect.
                $(matchedEl).find("input:checked").each(function() {
                    if ($(this).is("input[type='radio']") || $(this).is("input[type='checkbox']")) {
                        if ($(this).attr("data-initialchecked") != "true") {
                            $(this).prop("checked", false);
                        }
                    }
                });

                //disable/enable formSubmit if the *matched* dependent element is *required*
                //if ($(matchedEl).hasClass("checkBoxRequired") && $(matchedEl).is(":visible") && $(matchedEl).is(":checkbox")) {
                //    $('#formContinue').prop('disabled', true);
                //} else {
                //    $('#formContinue').prop('disabled', false);
                //}
                setContinueBtnText();
            }
        });

        $(elementsToShow).each(function(x, v) {
            var matchedEl = $("[data-elementid='" + v + "']");
            if (groupItem.length > 0) {
                matchedEl = groupItem.find("[data-elementid='" + v + "']");
            }
            if (!$(matchedEl).data("persistdisabled")) {
                $(matchedEl).prop('disabled', false);
            }

            if ($(matchedEl).is("select:not([multiple])")) {
                if(!isWidget){
                    $(matchedEl).dropkick('refresh');
                }
            }
            $(matchedEl).find($("input[data-initialchecked='true']")).each(function() {
                if ($(this).is("input[type='radio']") || $(this).is("input[type='checkbox']")) {
                    $(this).attr("data-initialchecked", false);
                }
            });
            $(matchedEl).closest('.questionContainer, .form-text').show().attr('data-parent', eId);

            clearValidationErrors($(matchedEl));

            //disable/enable formSubmit if the *matched* dependent element is *required*
            //if ($(matchedEl).hasClass("checkBoxRequired") && $(matchedEl).is(":visible") && $(matchedEl).is(":checkbox")) {
            //    $('#formContinue').prop('disabled', true);
            //} else {
            //    $('#formContinue').prop('disabled', false);
            //}
            setContinueBtnText();

        });


        $(sectionsToHide).each(function(x, v) {
            if ($.inArray(v, sectionsToShow) !== 0) {
                var matchedSctn = $("[data-sectionid='" + v + "']");
                matchedSctn.prop('disabled', true);
                matchedSctn.hide();
            }
        });

        $(sectionsToShow).each(function(x, v) {
            var matchedSctn = $("[data-sectionid='" + v + "']");
            $(matchedSctn).prop('disabled', false);
            $(matchedSctn).show().attr('data-parent', eId);
        });
    }

    function applyGroupDependency(elem) {
        var id = elem.find("option:selected, input:checked").data("optionid");
        var eId = elem.data("elementid");

        // Show/Hide groups dependent on the specific option
        elem.children('option:not(:selected), input:not(:checked)').each(function() {
            var unselectedId = $(this).data("optionid");

            if (questionGroupDependencies[unselectedId]) {
                $(questionGroupDependencies[unselectedId]).each(function(x, v) {

                    var matchedGrp = $("[data-groupid='" + v + "']");
                    matchedGrp.prop('disabled', true);
                    matchedGrp.hide();
                });
            }
        });

        // Show groups dependent on the selected option
        if (questionGroupDependencies[id]) {
            $(questionGroupDependencies[id]).each(function(x, v) {
                var matchedGrp = $("[data-groupid='" + v + "']");
                matchedGrp.show().attr('data-parent', eId);
                matchedGrp.prop('disabled', false);
            });
        }
    }

    function clearValidationErrors(elem) {
        var container = $(elem).closest(".questionContainer");
        var lbl = container.find('label.error');
        $(container).find(".input-validation-error").removeClass("input-validation-error");
        $(lbl).hide();
    }

    function applyMultiSelectDependency(elem) {
        var parentid = elem.attr("id");

        var eId = elem.closest('.questionContainer').data("parent");
        var dependentElements = [];
        var visibledependentElements = [];

        //If there's a mismatch between the control (correct) and the underlying field (sometimes incorrect),
        //we need to correct the latter
        if (JSON.stringify(elem.val()) !== JSON.stringify(elem.data("kendoMultiSelect").value())) {
            elem.val(elem.data("kendoMultiSelect").value());
        }

        elem.children('option').each(function() {
            if (optionIdMap[parentid]) {
                var depId = optionIdMap[parentid][$(this).val()];
                if (questionElementDependencies[depId]) {
                    dependentElements.push(questionElementDependencies[depId]);

                    if ($($(this)).is(':selected')) {
                        visibledependentElements.push(questionElementDependencies[depId]);
                    }
                }
            }
        });

        $([].concat.apply([], dependentElements)).each(function(e, v) {
            if ($.inArray(v, $([].concat.apply([], visibledependentElements))) < 0) {
                $("[data-elementid='" + v + "']").closest('.questionContainer').hide();
                $("[data-parent='" + v + "']").hide();
                clearRevealElements($("[data-elementid='" + v + "']"));
            } else {

                var el = $("[data-elementid='" + v + "']");
                el.prop('disabled', false);

                //need to refresh the drop if this is a dropdown
                if (el.is(':not(select[multiple])') && el.is('select')) {
                    if(!isWidget){
                        el.dropkick('refresh', true);
                    }
                }
                //

                $("[data-elementid='" + v + "']").closest('.questionContainer').show().attr('data-parent', eId);
            }
        });
    }

    function applyDependencies(elem, auto) {
        // Show/Hide questions dependent on the specific option
        if (elem.is("[multiple]")) {
            applyMultiSelectDependency(elem);
        } else {
            applySelectRadioDependency(elem, auto);
        }

        // Show/Hide groups dependent on the specific option
        applyGroupDependency(elem);

        setTimeout(function() {
            hideDependentOptions(elem);
        }, 0);
    }

    function applyScoring(elem) {
        var scid;
        var sc;
        var typeid = elem.data("etypeid");
        var allAnswered = true;
        var score = 0;
        var elementsToHide = [];

        if (typeid == 4 || typeid == 5) {
            var group = elem.closest("div.radioGroup, div.checkboxGroup");
            scid = group.data("scoringgroupid");
            sc = sgMap[scid];
            $("div.radioGroup[data-scoringgroupid=" + scid + "], div.checkboxGroup[data-scoringgroupid=" + scid + "]").each(function() {
                //Right now this only gets the first answer back, rather than all, so it will not work as one would expect with checkboxes or multiselects
                //This can be fixed by rewriting the below part to get checked inputs, mark allAnswered as false if it doesn't have any, and otherwise cycle through
                //checked inputs and add their score one by one.
                //TODO: Do that
                var v = $(this).find('input:checked').data('score');
                if (!v) {
                    allAnswered = false;
                } else {
                    score += parseInt(v);
                }
            });
        }
        else {
            scid = elem.closest("select").data("scoringgroupid");
            sc = sgMap[scid];
            $('select[data-scoringgroupid=' + scid + ']').each(function () {
                var v = $(this).find("option:selected").data('score');
                if (v === "") {
                    allAnswered = false;
                } else {
                    score += parseInt(v);
                }
            });
        }

        if (allAnswered) {
            sc.forEach(function (item) {
                if (score >= item.MinValue && score <= item.MaxValue) {
                    item.FormElementIDs.forEach(function(eid) {
                        $('[data-elementid=' + eid + ']').closest('.questionContainer, .form-text').show();
                    });
                } else {
                    // We need to hide elements dependent on the current score rating
                    item.FormElementIDs.forEach(function (eid) {
                        elementsToHide.push(eid);
                    });
                }
            });
        }

        $(elementsToHide).each(function (x, v) {
            var matchedEl = $("[data-elementid='" + v + "']");
            matchedEl.prop('disabled', true);
            matchedEl.closest('.questionContainer, .form-text').hide();
        });
    }

    function hideDependentOptions(elem) {
        var optionsToShow = [];
        var optionsToHide = [];

        var isRepeating = false;

        if (elem.hasClass('repeating')) {
            isRepeating = true;
        }

        var fgi = $(elem.closest('.formGroupItem'));

        var elementId = elem.data('elementid');
        if (elementDependencies[elementId]) {
            elementDependencies[elementId].forEach(function(item) {
                // Does the dependent element have custom data?
                var depEl = $('[data-elementid="' + item + '"]');

                if (isRepeating) {
                    depEl = fgi.find('[data-elementid="' + item + '"]');
                }
                if (depEl.data('customdata') && elem.val() !== '') {
                    var parent = findParentElement(elementId);
                    var parentVal = '';
                    if (parent) {
                        if (isRepeating) {
                            parentVal = fgi.find('[data-elementid="' + parent + '"]').val();
                        } else {
                            parentVal = $('[data-elementid="' + parent + '"]').val();
                        }
                    }
                    if (depEl.is(':not(select[multiple])')) {
                        var loadingHtml = '<option value="">Loading...</option>';
                        depEl.html(loadingHtml);
                        if(!isWidget){
                            depEl.dropkick('refresh', true);
                        }
                    }

                    $.ajax({
                        type: "GET",
                        cache: false,
                        url: '/Form/Data',
                        data: { formID: formID, formElementID: item, parentVal: parentVal, val: elem.val() },
                        success: function(data) {
                            if (depEl.is(':not(select[multiple])')) {
                                var html = '<option value="">Select...</option>';
                                data.forEach(function(item) {
                                    html += '<option value="' + item.ID + '">' + item.Text + '</option>';
                                });
                                html += '</option>';

                                depEl.html(html);
                                if(!isWidget){
                                    depEl.dropkick('refresh', true);
                                }

                                var selVal = depEl.data('customdefault');
                                if(selVal) {
                                    if(!isWidget){
                                        depEl.dropkick('select', selVal);
                                    }
                                }
                            } else {

                                var depKMulti = depEl.data("kendoMultiSelect");

                                // Get the selcted values before destoring & regenerating the kendo multiselect
                                var selectedValues = $.map(depKMulti.dataItems(), function(val, i) {
                                    return val.value;
                                });

                                //kill kendo widget and remove leftover HTML from the native select
                                depKMulti.destroy();
                                $(depEl).unwrap('.k-multiselect').show().empty();
                                $(depEl).prev("div.k-multiselect-wrap").remove();

                                //empty all options from native select
                                $(depEl).empty();

                                //add new options to original select
                                data.forEach(function(item) {
                                    $(depEl).append($("<option></option>")
                                        .attr("value", item.ID)
                                        .text(item.Text));
                                });

                                //regenerate kendo with subset of options
                                $(depEl).kendoMultiSelect({
                                    autoClose: false,
                                    animation: false,
                                    autoWidth: true,
                                    height: 400,
                                    placeholder: 'Select',
                                    value: selectedValues
                                }).data("kendoMultiSelect");
                            }
                        },
                        error: function(a) {
                            //TODO
                        }
                    });
                }
            });
        }

        var selected = elem.find("option:selected, input:checked");
        var dependentElement;
        if (selected.val() === '') {
            return;
        }

        // Hide all the options dependent on options in this select which have NOT been selected
        elem.find("option:not(:selected)").each(function() {
            var badId = $(this).data("optionid");

            if (questionDependencies[badId]) {
                $.each(questionDependencies[badId], function(index, item) {
                    var el;
                    if (isRepeating) {
                        el = fgi.find('option[data-optionid=' + item.OptionID + ']');
                    } else {
                        el = $('option[data-optionid=' + item.OptionID + ']');
                    }
                    if(dependentElement==null) {
                        dependentElement = el.parent();
                    }

                    if(!$(el).hasClass('hide')){
                        $(el).addClass('hide');
                        optionsToHide.push($(el).attr('id'));
                        var dkel = $(el).closest('.selectcontainer').find('.dk-option[data-value="' + item.Value + '"]');
                        optionsToHide.push($(dkel).attr('id'));
                    }
                });
            }
        });

        var optionid = selected.data("optionid");

        if (questionDependencies[optionid]) {
            $.each(questionDependencies[optionid], function(index, item) {
                var el;
                if (isRepeating) {
                    el = fgi.find('option[data-optionid=' + item.OptionID + ']');
                } else {
                    el = $('option[data-optionid=' + item.OptionID + ']');
                }

                $(el).removeClass('hide');
                optionsToShow.push($(el).attr('id'));
                var dkel = $(el).closest('.selectcontainer').find('.dk-option[data-value="' + item.Value + '"]');
                optionsToShow.push($(dkel).attr('id'));
            });
        }

        var selList = [];
        $.each(optionsToHide, function(index, value) {
            var dd = $('#' + value);
            dd.hide();
            dd.addClass('hide');
            dd.prop('disabled', true);
            var ps = dd.closest('select');
            if (ps.length > 0) {
                var psId = ps.attr('id');
                if($.inArray(psId, selList) === -1) {
                    selList.push(ps.attr('id'));
                }
            }
        });

        $.each(optionsToShow, function(index, value) {
            var dd = $('#' + value);
            dd.show();
            dd.removeClass('hide');
            dd.removeClass('dk-option-disabled');
            dd.prop('disabled', false);
            var ps = dd.closest('select');
            if (ps.length > 0 ) {
                var psId = ps.attr('id');
                if($.inArray(psId, selList) === -1) {
                    selList.push(ps.attr('id'));
                }
            }
        });

        // For each child select list...
        $.each(selList, function(index, value) {
            // If the currently selected option is now hidden
            if ($('#' + value + ' option:selected').hasClass('hide')) {
                // .. and there is at least 1 not-hidden option
                if ($('#' + value + ' option:not(.hide)').length > 0) {
                    // .. default to that one
                    var newVal = $($('#' + value + ' option:not(.hide)')[0]).val();
                    if(!isWidget){
                        $('#' + value).dropkick('select', newVal);
                    }
                }
            }
        });

        //if dependent element is a k-multiselect, nuke it and rebuild with new options
        if(typeof(dependentElement)!="undefined") {
            if(dependentElement.is('select[multiple]')) {
                var dependentKendoSelect = $(dependentElement).data("kendoMultiSelect");
                dependentKendoSelect.destroy();
                $(dependentElement).unwrap('div.k-multiselect');
                if ($(dependentElement).prev("div.dk-select-multi")) {
                    $(dependentElement).prev("div.dk-select-multi").remove();
                }
                $(dependentElement).prev("div.k-multiselect-wrap").remove();
                $(dependentElement).next("span").remove();
                //optionsToHide should be already disabled, so kendo won't render those
                $(dependentElement).kendoMultiSelect({
                    autoClose: false,
                    animation: false,
                    autoWidth: true,
                    height: 400,
                    placeholder: "Select"
                }).data("kendoMultiSelect");

                //reinstate the original select options
                $(dependentElement).empty();
                var srtd;
                elem.find("option").each(function() {
                    var elemOptionId = $(this).data("optionid");
                    if (questionDependencies[elemOptionId]) {
                        srtd = questionDependencies[elemOptionId].sort(function (a, b) { return a.Sequence - b.Sequence });

                        $.each(srtd, function(index, item) {
                            if(!$(dependentElement).find("option[data-optionid='"+item.OptionID+"']").length) {
                                $(dependentElement).append($("<option></option>")
                                .attr("value", item.Value)
                                .attr("data-optionid", item.OptionID)
                                .attr("data-hasparent", true)
                                .attr("id", String.format("{0}_{1}", dependentElement.attr('id'),item.OptionID))
                                .text(item.Label));
                            } else {
                                $(dependentElement).find("option[data-optionid='"+item.OptionID+"']").appendTo($(dependentElement));
                            }
                        });
                    }
                });
            }
        }

        //rebuild select from questionDependency and reinitiate kendo to show new subset of options
        if(elem.is('select[multiple]')) {

            //if multi and selected count > 1, then iterate through each selected option
            //get dependent options and add all to new [] to add to native select

            var multiSelectOptionOptionIds = $(elem).data("kendoMultiSelect").value();
            var multiQuestionDependencies=[];
            for (var i = 0; i < multiSelectOptionOptionIds.length; i++) {
                //get optionID for selected values from orig kendo multi map
                var selectedMsOptionID = optionIdMap[elem.attr("id")][multiSelectOptionOptionIds[i]];
                //pull out the dependencies for this selected option
                if (questionDependencies[selectedMsOptionID]) {
                    for (var opt = 0; opt < questionDependencies[selectedMsOptionID].length; opt++) {
                        multiQuestionDependencies.push(questionDependencies[selectedMsOptionID][opt]);
                    }
                }
                //override global optionID to drive/find the dependent options
                optionid=selectedMsOptionID;
            }

            var associatedSelect_elID = questionElementDependencies[optionid];
            if (associatedSelect_elID) {
                var associatedKMulti = $("[data-elementid='" + associatedSelect_elID + "']").data("kendoMultiSelect");
                var associatedSelect = $("[data-elementid='" + associatedSelect_elID + "']");

                if (associatedKMulti != null || typeof(associatedKMulti) != "undefined") {

                    if (questionDependencies[optionid]) {

                        // Get the currently selcted values before destoring & regenerating the kendo multiselect
                        var selectedValues = $.map(associatedKMulti.dataItems(), function(val, i) {
                            return val.value;
                        });

                        //kill kendo widget and remove leftover HTML from the native select
                        associatedKMulti.destroy();
                        $(associatedSelect).unwrap('.k-multiselect').show().empty();
                        $(associatedSelect).prev("div.k-multiselect-wrap").remove();

                        //empty all options from native select
                        $(associatedSelect).empty();

                        // Sort the options if only one parent option selected
                        var srtd;
                        if(multiSelectOptionOptionIds.length>1) {
                            srtd = multiQuestionDependencies;
                        } else {
                            srtd = questionDependencies[optionid].sort(function(a, b) {
                                return a.sequence - b.sequence;
                            });
                        }

                        // ... add new options to native select
                        $.each(srtd, function(index, item) {
                            $(associatedSelect).append($("<option></option>")
                                .attr("value", item.Value)
                                .text(item.Label));
                        });

                        //regenerate kendo with subset of options
                        $(associatedSelect).kendoMultiSelect({
                            autoClose: false,
                            animation: false,
                            autoWidth: true,
                            height: 400,
                            placeholder: 'Select',
                            value: selectedValues
                        }).data("kendoMultiSelect");
                    }
                }
            }
        }
    }

    function clearRevealElements(matchedEl) {
        //clear inputs on hide
        matchedEl.prop('disabled', true);

        if (matchedEl.is("select[multiple]")) {
            matchedEl.data("kendoMultiSelect").value("");
            matchedEl.val('');
        } else if (matchedEl.is("select:not([multiple])")) {
            matchedEl.val('');
            if(!isWidget){
                var select = new Dropkick("#" + matchedEl.attr("id"));
                select.refresh();
            }
        } else if (matchedEl.is("input[type='radio']") || matchedEl.is("input[type='checkbox']")) {
            matchedEl.prop("checked", false);
        } else {
            matchedEl.val('');
        }
    }

    function hideTooltips() {
        $('.tooltip').each(function() {
            var tooltip = $(this);
            if (tooltip.attr('style')) {
                tooltip.hide();
            }
        });
    }

    function numForce() {
        var $input = $(this);
        $input.val($input.val().replace(/[^\d]+/g, ''));
    }

    function verifyRequiredFormElements() {
        if ($("input[type='checkbox'].checkBoxRequired:not(:checked):visible").length === 0) {

            if (hasRecaptcha) {
                if (isCaptchaChecked()) {
                    $('#formContinue').prop('disabled', false);
                }
                else {
                    $('#formContinue').prop('disabled', true);
                }
                } else {
                    $('#formContinue').prop('disabled', false);
                }
            } else {
                $('#formContinue').prop('disabled', true);
            }
    }

    function setContinueBtnText() {
        $('#formContinue').show();

        if ($('#genericForm .page:visible').data('finalpage') !== 'True') {
            $('#formContinue').prop('disabled', false);
            $('#formContinue').html(cbText);
        } else {
            //if ($("input[type='checkbox'].checkBoxRequired:not(:checked):visible").length > 0) {
            //    $('#formContinue').prop('disabled', true);
            //} else {
            //    $('#formContinue').prop('disabled', false);
            //}

            

            verifyRequiredFormElements();

            $('#formContinue').html(sbText);
        }
    }

    function setupGroupRequiredFields() {
        $('.formGroupItem').each(function() {
            var grp = $(this);
            var rqdQFilled=true;
            // ... Find elements that are grpRequired with none-empty values
            var grpedElementsWithVals = grp.find('input.grpRequired, select.grpRequired, textarea.grpRequired').filter(function() {
                return $(this).val() && $(this).val().length > 0;
            });
            // If there are any, activate required field validation on all required elements in the group
            if (grpedElementsWithVals.length > 0) {
                grp.find('input.grpRequired, select.grpRequired, textarea.grpRequired').each(function() {
                    $(this).attr('required', 'required');
                    if($(this).val()==""){
                        rqdQFilled=false;
                    }
                });
                if(!rqdQFilled){
                    $(grp).find("label").find("span.grpAstx").show();
                    $(grp).find('.grpRequiredMsg').fadeIn("fast");
                };
            }
        });
    }

    function applyGroupRequiredFields(elem) {
        var grpItem = $(elem).closest('.formGroupItem');
        var fc=0;

        $(grpItem).find('input.grpRequired, select.grpRequired, textarea.grpRequired').each(function() {
            fc++;
        });

        var grpedElementsWithVals = $(grpItem).find('.repeating').filter(function() {
            return $(this).val() && $(this).val().length > 0;
        });
        var grpedRequiredElementsWithVals = $(grpItem).find('.grpRequired').filter(function() {
            return $(this).val() && $(this).val().length > 0;
        });

        if (grpedElementsWithVals.length === 0 || grpedRequiredElementsWithVals.length===fc ) {
            $(grpItem).find('.grpRequired').each(function() {
                $(this).removeAttr('required');
                removeValErrs($(this));
                $(this).closest(".questionContainer").find("label").find("span.grpAstx").hide();
            });
            $(grpItem).find('.grpRequiredMsg').hide();
        }
        else
        {
            $(grpItem).find('.grpRequired').each(function() {
                $(this).attr('required', 'required');
                $(this).closest(".questionContainer").find("label").find("span.grpAstx").show();
            });
            $(grpItem).find('.grpRequiredMsg').show();
        }

    }

    function initdps(el) {
        var nowTemp = new Date();
        var now = new Date(nowTemp.getFullYear(), nowTemp.getMonth(), nowTemp.getDate(), 0, 0, 0, 0);

        if(el===undefined) {
            el=".fdp";
        }

        $(el).each(function() {
            var dp = $(this);
            dp.fdatepicker({
                language: 'en',
                format: 'mm-yyyy',
                onRender: function(date) {
                    var dr = null;
                    switch (dp.attr('data-drestrict')) {
                    case "rf":
                        dr = date.valueOf() > now.valueOf() ? 'disabled' : '';
                        break;
                    case "rp":
                        dr = date.valueOf() < now.valueOf() ? 'disabled' : '';
                        break;
                    }
                    return dr;
                }
            }).on('changeDate',function() {
                $(this).valid();
            });
        });
    }

    function addRepeat(formGroup){
        var oldRepeatIterator = formGroup.attr('data-repeatiterator');
        var repeatIterator = parseInt(oldRepeatIterator) + 1;
        var repeatcount = parseInt(formGroup.attr('data-repeatcount'));
        var minrepeatcount = parseInt(formGroup.attr('data-minrepeats'));
        var maxrepeatcount = parseInt(formGroup.attr('data-maxrepeats'));
        if (repeatcount < maxrepeatcount || !maxrepeatcount){
            var clones = formGroup.children('.formGroupItem').first().clone();
            clones.each(function() {

                $(this).attr('id', generateUUID());

                // Change the ids of the elements under the clone
                clones.find('*').each(function() {

                    var clonedEl = $(this);

                    if ((clonedEl.is('input') || clonedEl.is('textarea')) && !clonedEl.is(':radio') &&!clonedEl.is(':checkbox')) {
                        clonedEl.val('');
                    }
                    if (clonedEl.is('label.error')) {
                        clonedEl.remove();
                    }
                    if (clonedEl.hasClass('error')) {
                        clonedEl.removeClass('error');
                    }

                    // Tear down the old dropkick and create a new one
                    if(!isWidget){
                        if (clonedEl.is('select:not([multiple])')) {
                            clonedEl.dropkick('refresh');
                            clonedEl.dropkick('dispose');
                            clonedEl.siblings().remove();

                            // Give new ids to all the options
                            clonedEl.find('option:selected').removeAttr("selected");
                            clonedEl.find('option').each(function() {
                                var oid = $(this).attr('id');
                                var nid = oid + "_" + repeatIterator;
                                $(this).attr('id', nid);
                                //TODO: Need to add this new id to the dependency collections.. ?
                            });
                            clonedEl.dropkick();
                        }
                    }

                    var oldId = clonedEl.attr('id');
                    var newId;
                    if (oldId != undefined) {
                        newId = oldId.replace("_1", "_" + repeatIterator);
                        clonedEl.attr('id', newId);

                        if(clonedEl.is(':radio')||clonedEl.is(':checkbox')) {
                            clonedEl.prop('checked',false);
                            clonedEl.next('label').attr('for',newId);
                        }
                    }

                    // Replace the name based on the repeatIterator
                    var oldName = clonedEl.attr('name');
                    var newName;
                    if (oldName != undefined && !clonedEl.is(':radio')) {
                        newName = oldName.replace("#1", "#" + repeatIterator);
                        clonedEl.attr('name', newName);
                    }

                    //if this has class "radiogroup" and has >1 connected radios
                    //update the name attribute to keep them separate from repeated sections
                    if(clonedEl.hasClass('radioGroup')) {
                        if(clonedEl.children('input:radio').length>1) {
                            clonedEl.children('input:radio').each(function() {
                                var newName = $(this).attr("name") + "_" + repeatIterator;
                                $(this).attr("name",newName);
                            });
                        }
                    }

                    if(clonedEl.hasClass('datePicker')) {
                        initdps(clonedEl);
                    }

                    if (clonedEl.hasClass('mobilePhone')) {
                        createPhoneInput(clonedEl[0], _pc, _oc);
                        var mcontainer = clonedEl.closest('.mobileContainer');
                        mcontainer.append('<label id="mobileUnavailable-msg" class="validation-summary-invalid hide">Sorry, that number is unavailable</label>');
                    }
                });

                // Set the count in the title
                //clones.find('.formGroupCount').each(function() {
                //    $(this).text(repeatcount);
                //});

                var repeatBtns = formGroup.find('.repeatbtnContainer')[0];
                if (!$(this).hasClass('repeatbtnContainer')) {
                    $(this).insertBefore(repeatBtns);
                }
            });

            formGroup.find("[data-hasdependencies='true']").each(function() {
                applyDependencies($(this), true);
            });

            //show remove or trash button/icon
            formGroup.children('.formGroupItem').each(function() {
                if($(this).hasClass('collapsed')) {
                    $(this).find('.formGroupRemoveIcon').show();
                } else {
                    $(this).find('.removeRepeat').show();
                }
            });
            formGroup.find('.removeRepeat').show();
            if (formGroup.find('[name^=PID94#]').length > 0){
                $(clones).find("[name^=PID94#]").each(function () {
                    $(this).rules('add', {
                        dateLaterThan: {
                            param:
                                function (e) {
                                    var associatedStartDateEl = $(e).closest('div.formGroupItemContent').find('input[data-pid="93"]');
                                    return associatedStartDateEl;
                                }
                        }
                    })
                });
            }
            if (formGroup.find('[name^=PID99#]').length > 0){
                $(clones).find("[name^=PID99#]").each(function () {
                    $(this).rules('add', {
                        dateLaterThan: {
                            param:
                                function (e) {
                                    var associatedStartDateEl = $(e).closest('div.formGroupItemContent').find('input[data-pid="98"]');
                                    return associatedStartDateEl;
                                }
                        }
                    })
                });
            }

            repeatcount += 1;
            //repeatIterator += 1;
            formGroup.attr('data-repeatiterator', repeatIterator);
            formGroup.attr('data-repeatcount', repeatcount);
            // If we've hit the maximum number of repeats, we disable the button.
            if (repeatcount >= maxrepeatcount) {
                formGroup.addClass("max-repeat-reached");
                formGroup.find('.addRepeat.button.small').prop("disabled", true);
                formGroup.find('.repeatbtnContainer').hide();
            }
            var removebtn;
            if (repeatcount <= minrepeatcount) {
                removebtn = formGroup.find('.removeRepeat.button.small');
                removebtn.prop("disabled", true);
                removebtn.hide();
            } else {
                removebtn = formGroup.find('.removeRepeat.button.small');
                removebtn.prop("disabled", false);
                removebtn.show();
            }

        }
    }

    var optionIdMap = {};
    var extId = '' != null ? '' : null;
    var resumeErrorList = [];

    $(document).ready(function() {

        function isCaptchaChecked() {
            if (typeof (grecaptcha) != "undefined" && typeof(grecaptcha.getResponse()) != "undefined") {
                return grecaptcha && grecaptcha.getResponse().length !== 0;
            } else {
                return false;
            }
        }

        ;

        setContinueBtnText();
        sendAnalytics('Load', 'Get Job Alerts', hasCustomAnalytics);


        $('body').on('propertychange input', 'input[type="number"]', numForce);

        $.extend($.validator.messages, {
            required: "This field is required",
            pattern: "Invalid format"
        });

        $('.formGroup').each(function() {
            var minrepeats = parseInt($(this).attr('data-minrepeats'));
            for (var j = 1; j < minrepeats; j++){
                addRepeat($(this));
            }
        });

        $.validator.addMethod('passwordStrength', function (x, element) {
            var parseResult = zxcvbn($(element).val())
            $.validator.messages.passwordStrength = "The password entered does not meet the required strength conditions. Please retry with a strong password.";
            return parseResult.score==4;
        }, $.validator.messages.passwordStrength);


        var WAFCustom12SpecialCharRegex = /((?:[~!@#$%^&*()\-+={}[\]|:;\"'´’‘`<>][^~!@#$%^&*()\-+={}[\]\|:;\"'´’‘`<>]*?){12})/;
        $.validator.addMethod('customWAF12CharRule', function (value, element) {
            $.validator.messages.customWAF12CharRule = "Please do not use more than 12 of the following special characters: ~!@#$%^&amp;*()\-+={}[\]|:;\&quot;&#39;´&#8217;&#8216;`&lt;&gt;";
            var validWafTest = true;
            if (WAFCustom12SpecialCharRegex.test(value)) {
                //value has passed the regex meaning it will fail WAF policy, return false i.e. invalid
                validWafTest = false;
            }
            return validWafTest;
        }, $.validator.messages.customWAF12CharRule);

        $.validator.addMethod("dateEarlierThan", function(value, element, params) {
            var thisDate, otherDate;
            var thisDateVals = value.split("-");
            var otherDateVals = $(params).val().split("-");

            if ('mm-yyyy' == 'dd-mm-yyyy') {
                thisDate = new Date(thisDateVals[2], thisDateVals[1] - 1, thisDateVals[0]);
                otherDate = new Date(otherDateVals[2], otherDateVals[1] - 1, otherDateVals[0]);
            }
            else if ('mm-yyyy' == 'yyyy-mm-dd') {
                thisDate = new Date(thisDateVals[0], thisDateVals[1] - 1, thisDateVals[2]);
                otherDate = new Date(otherDateVals[0], otherDateVals[1] - 1, otherDateVals[2]);
            }
            else if ('mm-yyyy' == 'mm-yyyy') {
                thisDate = new Date(thisDateVals[1], thisDateVals[0] - 1, 1);
                otherDate = new Date(otherDateVals[1], otherDateVals[0] - 1, 1);
            }
            else if ('mm-yyyy' == 'yyyy-mm' ||
                'mm-yyyy' == 'yy-mm') {
                thisDate = new Date(thisDateVals[1], thisDateVals[0] - 1, 1);
                otherDate = new Date(otherDateVals[1], otherDateVals[0] - 1, 1);
            }
            else {
                thisDate = new Date(value);
                otherDate = new Date($(params).val());
            }
            if($.trim($(params).val()) && $(element).is('[required]')) {
                if (!/Invalid|NaN/.test(thisDate)) {
                    return thisDate < otherDate;
                }
                return isNaN(value) && isNaN($(params).val())
                    || (Number(value) < Number($(params).val()));
            } else {
                return true;
            }
        },'Start Date must be before End Date.');

        $.validator.addMethod("dateLaterThan", function(value, element, params) {
            var thisDate, otherDate;
            var thisDateVals = value.split("-");
            var otherDateVals = $(params).val().split("-");

            if ('mm-yyyy' == 'dd-mm-yyyy') {
                thisDate = new Date(thisDateVals[2], thisDateVals[1] - 1, thisDateVals[0]);
                otherDate = new Date(otherDateVals[2], otherDateVals[1] - 1, otherDateVals[0]);
            }
            else if ('mm-yyyy' == 'yyyy-mm-dd') {
                thisDate = new Date(thisDateVals[0], thisDateVals[1] - 1, thisDateVals[2]);
                otherDate = new Date(otherDateVals[0], otherDateVals[1] - 1, otherDateVals[2]);
            }
            else if ('mm-yyyy' == 'mm-yyyy') {
                thisDate = new Date(thisDateVals[1], thisDateVals[0] - 1, 1);
                otherDate = new Date(otherDateVals[1], otherDateVals[0] - 1, 1);
            }
            else if ('mm-yyyy' == 'yyyy-mm' ||
                'mm-yyyy' == 'yy-mm') {
                thisDate = new Date(thisDateVals[1], thisDateVals[0] - 1, 1);
                otherDate = new Date(otherDateVals[1], otherDateVals[0] - 1, 1);
            }
            else {
                thisDate = new Date(value);
                otherDate = new Date($(params).val());
            }
            if($.trim($(params).val()) && $.trim(value) ) {
                if (!/Invalid|NaN/.test(thisDate)) {
                    return thisDate > otherDate;
                }
                return isNaN(value) && isNaN($(params).val())
                    || (Number(value) > Number($(params).val()));
            }else {
                return true;
            }
        },'End Date must be after Start Date');

        var invalidateHtmlTagsRegex = /<(|\/|[^\/>][^>]+|\/[^>][^>]+)>/;
        $.validator.addMethod('invalidateHtmlTags', function (value, element) {
            $.validator.messages.invalidateHtmlTags = "Please do not use any HTML or the symbol &lt; or &gt; in your response.";
            return this.optional(element) || !invalidateHtmlTagsRegex.test(value.toLowerCase());
        }, $.validator.messages.invalidateHtmlTags);

        var invalidateEncodedHtmlTagsRegex = /&[#;a-z0-9]+;/;
        $.validator.addMethod('invalidateEncodedHtmlTags', function (value, element) {
            $.validator.messages.invalidateEncodedHtmlTags = "Please do not use any HTML or the symbol &lt; or &gt; in your response.";
            return this.optional(element) || !invalidateEncodedHtmlTagsRegex.test(value.toLowerCase());
        }, $.validator.messages.invalidateEncodedHtmlTags);

        $.validator.addClassRules('datePickerEndDate', {
            dateLaterThan: function(e) {
                var assStartDateEl = $(e).closest('div.formGroupItemContent').find('input.datePickerStartDate');
                return assStartDateEl;
            }//end date must be later than start date

        });
        $.validator.addClassRules('datePickerStartDate', {
            dateEarlierThan: function(e) {
                var assEndDateEl = $(e).closest('div.formGroupItemContent').find('input.datePickerEndDate');
                return assEndDateEl;
            }//startdate must be earlier than end date
        });

        var validator = $("#genericForm").validate({
            onkeyup: false,
            onfocusout: function (el) {
                if (!$(el).hasClass('fdp') && $(el).valid() && !$(el[type = 'tel'])) {

                    if ($(el).hasClass("required")) {
                        $(el).removeClass("input-validation-error");
                        if ($(el).is('select[multiple]')) {
                            validateMultiSelect($(el), true);
                        }
                    }
                }

                if (!$(el).hasClass('fdp') && !$(el).valid() && !$(el[type = 'tel'])) {
                    if ($(el).hasClass("required")) {
                        $(el).addClass("input-validation-error");
                        if ($(el).is('select[multiple]')) {
                            validateMultiSelect($(el), false);
                        }
                    }
                }
            },
            rules: {

                "PID2#1": {
                    customemail: true
                },
                PID2: {
                    customemail: true,
                    remote: {
                        depends: function(el) {
                            if (formTypeID === 56 || formTypeID === 57 || formTypeID === 58 || emailChecked()) {
                                lastCheckedEmail = $(el).val();
                                return false;
                            }
                            var attr = $(el).attr('data-valueExists');
                            var eCheck = true;
                            if (typeof attr !== typeof undefined || attr !== false) {
                                if ($(el).val() == $(el).attr('data-origvalue')) {
                                    eCheck = false;
                                    lastCheckedEmail = $(el).val();
                                }
                            }
                            return eCheck;
                        },
                        param: {
                            type: "POST",
                            url: '/register/CheckEmail',
                            data: {
                                remote: true,
                                emailAddress: function () {
                                    return $("[data-pid='2']").val();
                                },
                                clientID: $("#scID").val()
                            },
                            complete: function (obj, xhr) {
                                var el = $("[data-pid='2']");
                                el.valid();

                                if (obj.responseJSON === false) {
                                    el.addClass("input-validation-error");

                                    if (hasEmailOTP && validateEmailIfExists) {
                                        $('.otp-input').closest('.questionContainer').show();
                                        $('#emailverification').prop('disabled', true);
;                                       var checkedEmail = $('#email').val().trim();
                                        sendOTPCode(checkedEmail, function (result) {
                                            haveSentOTPCode = result.Success;
                                            window.matchedSubscriberID = result.ResponseCode;
                                            if(result.Success)
                                                $('#emailverification').prop('disabled', false);
                                        });
                                    }
                                }
                                else {
                                    el.removeClass("input-validation-error").removeClass("error");
                                    $('.otp-input').closest('.questionContainer').hide();
                                    $('#emailverification').prop('disabled', true);
                                    window.matchedSubscriberID = undefined;
                                    lastCheckedEmail = $("[data-pid='2']").val();
                                }
                            }
                        }
                    }
                },
                "PID7#1": {
                    mobilePhoneValid: true
                },

                PID7: {
                    mobilePhoneValid: {
                        depends: function (el)
                        {
                            if (formTypeID === 58) return false;
                            var el_iti = window.intlTelInput.getInstance(el);
                            var rclean = el_iti.getNumber();
                            if (mobileInputIsOptional && rclean.length == 0) {
                                return false;
                            }
                            return true;
                        }
                    },
                   remote: {
                       depends: function (el) {
                           var el_iti = window.intlTelInput.getInstance(el);
                           var rclean = el_iti.getNumber();
                           if (formTypeID === 56 || formTypeID === 57 || formTypeID === 58 || mobileChecked()) {
                               lastCheckedMobile = rclean;
                               return false;
                           }
                            var attr = $(el).attr('data-valueExists');

                            $(el).removeData('origvalue');
                           if (mobileInputIsOptional && rclean.length == 0) {
                               return false;
                            }
                            var mCheck = true;
                            var validCountry = (_oc.length != 0 ? $.inArray(el_iti.getSelectedCountryData().iso2, _oc) >= 0 : true);
                            if (el_iti.isValidNumber() && validCountry === true) {
                                mCheck = true;
                                if (typeof attr !== typeof undefined || attr !== false) {

                                    if (rclean == $(el).attr('data-origvalue')) {
                                        mCheck = false;
                                        lastCheckedMobile = rclean;
                                    }
                                }
                            }
                            else {
                                mCheck = false;
                            }
                            return mCheck;
                        },
                        param: {
                            type: "POST",
                            url: '/register/CheckPhone',
                            data: {
                                remote: true,
                                phoneNumber: function () {
                                    var el_iti = window.intlTelInput.getInstance($("[data-pid='7']")[0]);
                                    return el_iti.getNumber();
                                },
                                clientID: $("#scID").val()
                            },
                            complete: function (obj, xhr) {
                                var el = $("[data-pid='7']");
                                var el_iti = window.intlTelInput.getInstance(el[0]);
                                var checkedNumber = el_iti.getNumber();
                                if (obj.responseJSON === false) {
                                    el.addClass("input-validation-error");
                                }
                                else {
                                    el.removeClass("input-validation-error").removeClass("error");

                                    if ((has2fa /*&& !haveSent2faCode*/) && validateMSISDNWith2FAOnChange) {
                                        $('.2fa-input').closest('.questionContainer').show();
                                        send2faCode('', checkedNumber, function (result) {
                                            haveSent2faCode = result;
                                            if (result)
                                                el.attr("data-origvalue", checkedNumber);
                                        });
                                    }
                                    lastCheckedMobile = checkedNumber;
                                }
                            }
                        }
                    }
                },
                confirm_email: {
                    equalToCustomEmailIgnoreCase: { el: "#email", label: "Emails" }
                },
                confirm_mobile: {
                    equalToMobilePhoneValid: '#mobile'
                },
                confirm_password: {
                    equalToIgnoreCase: { el: "#password", configMatchMsg: "The password and confirmation password do not match." }
                },
                password: {
                    passwordStrength: {depends: function () { return $("#password").val() != "";}}
                },
                PID3: {
                    PostcodeUSA: { depends: function () { return $("#country").val() == "United States"; } }, PostcodeArgentina: { depends: function () { return $("#country").val() == "Argentina"; } }, PostcodeAustralia: { depends: function () { return $("#country").val() == "Australia"; } }, PostcodeBrazil: { depends: function () { return $("#country").val() == "Brazil"; } }, PostcodeCanada: { depends: function () { return $("#country").val() == "Canada"; } }, PostcodeChina: { depends: function () { return $("#country").val() == "China"; } }, PostcodeUK: { depends: function () { return $("#country").val() == "United Kingdom"; } }, PostcodeFinland: { depends: function () { return $("#country").val() == "Finland"; } }, PostcodeFrance: { depends: function () { return $("#country").val() == "France"; } }, PostcodeGermany: { depends: function () { return $("#country").val() == "Germany"; } }, PostcodeGreece: { depends: function () { return $("#country").val() == "Greece"; } }, PostcodeIndia: { depends: function () { return $("#country").val() == "India"; } }, PostcodeMexico: { depends: function () { return $("#country").val() == "Mexico"; } }, PostcodeNewZealand: { depends: function () { return $("#country").val() == "New Zealand"; } }, PostcodeSingapore: { depends: function () { return $("#country").val() == "Singapore"; } }, PostcodeSouthAfrica: { depends: function () { return $("#country").val() == "South Africa"; } }, PostcodeSpain: { depends: function () { return $("#country").val() == "Spain"; } }, PostcodeTurkey: { depends: function () { return $("#country").val() == "Turkey"; } }, PostcodeUruguay: { depends: function () { return $("#country").val() == "Uruguay"; } }, PostcodeNetherlands: { depends: function () { return $("#country").val() == "Netherlands"; } }, PostcodeSwitzerland: { depends: function () { return $("#country").val() == "Switzerland"; } }, PostcodeSaudiArabia: { depends: function () { return $("#country").val() == "Saudi Arabia"; } }, PostcodeBahrain: { depends: function () { return $("#country").val() == "Bahrain"; } }, PostcodeEthiopia: { depends: function () { return $("#country").val() == "Ethiopia"; } }, PostcodePortugal: { depends: function () { return $("#country").val() == "Portugal"; } }
                }
            },
            errorPlacement: function(error, element) {
                if (element.attr("type") == "radio" || element.attr("type") == "checkbox" ) {
                    error.insertBefore(element);
                }
                else if($(element).is('select[multiple]')){
                    var sc = element.closest("div.selectcontainer");
                    error.appendTo(sc);//.css("margin-top","-20px");
                }
                else {
                    error.insertAfter(element);
                }
            },
            messages:
            {
                PID7: {remote: "Sorry, that mobile number is unavailable"},
                PID2: {remote: "Sorry, that email address is unavailable"},
                password: {pattern: "The password provided does not match the requirements, please check and try again"},
                confirm_password: {pattern: "The password provided does not match the requirements, please check and try again"},

            }
        });

        //$("input[type=text]").rules("add", "customWAF12CharRule");
        $("[name^=PID94#]").each(function(){
            $(this).rules('add', {
                dateLaterThan: {
                    param:
                        function (e) {
                            var associatedStartDateEl = $(e).closest('div.formGroupItemContent').find('input[data-pid="93"]');
                            return associatedStartDateEl;
                        }
                }
            })
        });
        $("[name^=PID99#]").each(function () {
            $(this).rules('add', {
                dateLaterThan: {
                    param:
                        function (e) {
                            var associatedStartDateEl = $(e).closest('div.formGroupItemContent').find('input[data-pid="98"]');
                            return associatedStartDateEl;
                        }
                }
            })
        });

        if(!isWidget){
            $(".CandidateProfileForm select:not([multiple])").dropkick({
                change: function() {
                    var c = $(this.data.elem).closest('.questionContainer');
                    var s = c.find("div.dk-selected");
                    $(this.data.elem).next().valid();

                    if(this.value == "") {
                        if($(this.data.elem).hasClass('required') || $(this.data.elem).hasClass('grpRequired')) {
                            $(s).addClass("error");
                        }
                    } else if(this.value != "") {
                        $(s).removeClass("error");
                    }
                }
            });
        }

        $('.ts-switch').kendoSwitch({
            change: switchChange
        });
        //bind switch to associated input to pick up change event when checking programatically
        $(document).find('.ts-switch').each(function(){
            var switchData = $(this).data("kendoSwitch");
            if (switchData) {
                switchData.bind("change", function(e) {
                    $(this.element).trigger('change');
                });
            }
        });

        // Map the option values to option ids (since kendo destroys and data aattributes on options)
        $(".CandidateProfileForm select[multiple]").each(function() {
            var nativeSelect = $(this);
            var map = {};
            var any = false;
            nativeSelect.children('option').each(function() {
                var optionid = $(this).data("optionid");
                map[$(this).val()] = optionid;
                any = true;
            });

            if(any) {
                optionIdMap[nativeSelect.attr('id')] = map;
            }
            var ph = 'Select';
            if (isWidget) {
                ph = nativeSelect.data('displayname');
            }
            nativeSelect.kendoMultiSelect({
                autoClose: false,
                animation: false,
                autoWidth: true,
                height: 240,
                placeholder: ph,
                downArrow: true,
                highlightFirst: false
            }).data("kendoMultiSelect");

            //reinstate data-attrs onto native select options
            //we can then find the options in the dependent filtering code below
            nativeSelect.children('option').each(function() {
                var childOptionOptionId = optionIdMap[nativeSelect.attr('id')][$(this).val()];
                $(this).attr("data-optionid", childOptionOptionId).attr("data-hasparent", true).attr("id", String.format("{0}_{1}", nativeSelect.attr('id'),childOptionOptionId));
            });

        });

        $('.CandidateProfileForm select[multiple]').removeAttr("style").closest('div.question');

        //$('.CandidateProfileForm .k-multiselect .k-input').attr('readonly', "readonly");


        $("option[data-hasparent]").each(function() {
            var childVal = $(this).text();
            $(this).closest('.selectcontainer').find('.dk-option[data-value="' + childVal + '"]').each(function() {
                $(this).hide();
            });
        });

        initdps();

        $(".CandidateProfileForm select[multiple]").each(function() {
            $(this).change(function (event) {
                var min = $(this).data('mincount');
                var max = $(this).data('maxcount');
                var id = $(this).children("option[value='" + event+ "']").attr('id');

                if (min && $(this).val().length < min) {
                    // Don't show validation message on min selection until submit
                } else if (max && $(this).val().length > max) {
                    $('#' + id).prop('selected', false);
                    $(this).siblings('span.info').html('<span class="warn">Please select a maximum of ' + max + ' options.</span>');
                } else {
                    //last_valid_selection = $(this).val();
                    $(this).siblings('span.info').empty();
                }
            });
        });

        $("input[type='checkbox'].checkBoxRequired").change(function (event) {

            if ($(this).is(":checked")) {
                verifyRequiredFormElements();
            } else {
                var isFinal = $('#genericForm .page:visible').data('finalpage');
                if (isFinal === 'True') {
                    $('#formContinue').prop('disabled', true);
                }
            }

        });

        $("input[type='radio'], input[type='checkbox']").change(function(event) {
            if ($(this).prop('checked') && $.inArray($(this).data('optionid'), terminalOptions) > -1) {
                $('#genericFormBtnContainer').hide();
                window.scroll(0, 0);
            } else {
                var terminal = false;
                $("input[type='radio'], input[type='checkbox']").each(function() {
                    if ($(this).prop('checked') && $.inArray($(this).data('optionid'), terminalOptions) > -1) {
                        terminal = true;
                        return false;
                    }
                });

                if (terminal === true) {
                    $('#genericFormBtnContainer').hide();
                    window.scroll(0, 0);
                } else {
                    $('#genericFormBtnContainer').show();
                }
            }
        });




        //Automatically run through and show elements dependent on options which are selected
        $("[data-hasdependencies='true']").each(function () {
            applyDependencies($(this), true);
        });

        // Setup change events on elements with dependencies
        $(document).on("change", "[data-hasdependencies='true']", function() {
            applyDependencies($(this), false);
        });

        // Setup change events on elemetns with scoring
        $(document).on("change", "[data-hasscoringgroup='true']", function () {
            applyScoring($(this));
        });

        // Wire up change/keyup events for required field validation to elements in form groups
        setupGroupRequiredFields();
        $(document).on("change", ".formGroup select", function() {
            applyGroupRequiredFields($(this));
        });
        $(document).on("keyup", ".formGroup input, .formGroup textarea", function() {
            applyGroupRequiredFields($(this));
        });
        $(document).on("changeDate", ".formGroup .datePicker", function() {
            applyGroupRequiredFields($(this));
        });

        $(document).on("click", "#formUnsubscribe", function(e) {
            e.preventDefault();
            window.location.href = '/Account/Delete';
            //$("#formConfirmUnsubscribe").closest('.questionContainer').show();
        });

        $(document).on("click", ".fa-calendar", function(e) {
            $(this).closest('.questionContainer').find('.fdp').each(function(index, value) {
                $(this).fdatepicker('show');
            });
        });

        $(document).on("click", ".fdpClose", function(e) {
            $(this).closest('.questionContainer').find('.fdp').each(function(index, value) {
                $(this).val('');
                if($(this).hasClass("grpRequired")) {
                    applyGroupRequiredFields($(this));
                }
            });
        });

        $(document).on("click", ".addRepeat", function(e) {
            var btn = $(this);
            var formGroup = btn.closest('.formGroup');
            addRepeat(formGroup);
            var repeatCount = formGroup.attr('data-repeatcount');
            var minrepeatcount = parseInt(formGroup.attr('data-minrepeats'));
            if (repeatCount > minrepeatcount) {
                var removebtn = formGroup.find('.removeRepeat.button.small');
                removebtn.prop("disabled", false);
                removebtn.show();
            }
        });

        $(document).on("click", ".removeRepeat, .formGroupRemoveIcon", function(e) {
            // Set the count of repeating groups
            var formGroup = $(this).closest('.formGroup');
            var repeatCount = formGroup.attr('data-repeatcount');
            repeatCount = parseInt(repeatCount) - 1;
            formGroup.attr('data-repeatcount', repeatCount);

            // Remove this repeat
            $(this).closest('.formGroupItem').remove();
            var minrepeatcount = parseInt(formGroup.attr('data-minrepeats'));
            if (repeatCount < 2 || repeatCount <= minrepeatcount) {
                //If only one repeat left, hide the remove/trash button
                formGroup.find('.removeRepeat').hide();
                formGroup.find('.formGroupRemoveIcon').hide();
            }
            var maxrepeatcount = parseInt(formGroup.attr('data-maxrepeats'));
            if (repeatCount < maxrepeatcount) {
                formGroup.removeClass("max-repeat-reached");
                formGroup.find('.addRepeat.button.small').prop("disabled", false);
                formGroup.find('.repeatbtnContainer').show();
            }
        });

        $(document).on("click", ".formGroupExpand", function(e) {
            var fgi = $(this).closest('.formGroupItem');
            fgi.removeClass('collapsed');
            fgi.find('.formGroupItemContent').show();
            fgi.find('.formGroupExpand').hide();
            fgi.find('.formGroupRemoveIcon').hide();
            fgi.find('.formGroupCollapse').show();

            // Only show the "Remove Group" trash icon if there is more than one repeat on the group
            var formGroup = $(this).closest('.formGroup');
            var repeatCount = formGroup.attr('data-repeatcount');
            if (repeatCount > 1) {
                $(this).closest('.formGroupItem').find('.removeRepeat').show();
            }
        });

        $(document).on("click", ".formGroupCollapse", function(e) {
            var fgi = $(this).closest('.formGroupItem');
            fgi.addClass('collapsed');
            fgi.find('.formGroupItemContent').hide();
            fgi.find('.formGroupCollapse').hide();
            fgi.find('.removeRepeat').hide();
            fgi.find('.formGroupExpand').show();

            // Only show the "Remove Group" trash icon if there is more than one repeat on the group
            var formGroup = $(this).closest('.formGroup');
            var repeatCount = formGroup.attr('data-repeatcount');
            if (repeatCount > 1) {
                $(this).closest('.formGroupItem').find('.formGroupRemoveIcon').show();
            }
        });

        $(document).on("click", "#formBack", function(e) {
            var currentPage = $('#genericForm .page:visible').data('pagenum');
            if (currentPage > 1) {
                $('#genericForm .page:visible').hide();
                $('#genericForm .page[data-pageNum=' + (currentPage - 1) + ']').show();
                $('#genericForm .pageHeader:visible').hide();
                $('#genericForm .pageHeader[data-pageNum=' + (currentPage - 1) + ']').show();
            }
            if (currentPage <= 2) {
                $('#backBtnContainer').hide();
            }
            $(".step-progress [data-page='" + (currentPage) + "']").addClass('inactive');
            var pbp = $(".step-progress [data-page='" + (currentPage-1) + "']").find('span.step-number-icon');
            $(pbp).addClass('fc-progress-1-inverted').removeClass('fc-tick-circle');
            $("body").animate({"scrollTop": $("#genericForm").offset().top - 10}, 700);
            $("#formBack").blur();
            hideTooltips();
            setContinueBtnText();
            sendAnalytics('Move Back', 'Form', 'Back to page: ' + (currentPage - 1), hasCustomAnalytics);

        });

        $(document).on("click", "#WorkdayValidationSubmit", function (e){
            e.preventDefault();
            var btn = $(this).prop("disabled", true);
            var btnText = btn.text();
            btn.html("<img src='/content/img/loadingalt.gif'></img>");
            $("#validateMessageError").html("");

            var workdayValidator = btn.parent(".workday-validator-wrapper");
            var name = workdayValidator.attr("id");
            var wdvalidatordata = {
                __RequestVerificationToken: $("[name='__RequestVerificationToken']").val(),
                validationEmpID: workdayValidator.find("#" + name + "-empid").val(),
                validationLastName: workdayValidator.find("#" + name + "-last-name").val(),
                yearOfBirth: workdayValidator.find("#" + name + "-yob").val()
                }
            $.ajax({
                url: "/account/validate",
                type: "POST",
                data: wdvalidatordata,
                success: function (data) {
                    if (data.success == true) {
                        $("#validateMessageSuccess").html("<i class=\"fa fa-check-circle\"></i> Successfully validated").show();
                    }
                    else {
                        $("#validateMessageError").html("<i class=\"fa fa-times-circle\"></i> " + data.message).show();
                    }

                },
                error: function (data) {
                    $("#validateMessageError").html("<i class=\"fa fa-times-circle\"></i> " + (data.message != undefined ? data.message : "Sorry, there was an error validating you. Please reload the page and try again or contact support@loopworks.com.")).show();
                },
                complete: function () {
                    btn.text(btnText).prop("disabled", false);
                }
            });

        });

        $(document).on("click", ".resend-2fa", function (e) {
            var el_iti = window.intlTelInput.getInstance($('.mobilePhone')[0]); //surely we shouldn't use a class selector here, we might get >1
            send2faCode('', el_iti.getNumber());
        });

        $(document).on("click", ".resend-otp", function (e) {
            $(".email-verification-info").hide();
            sendOTPCode($('#email').val());
        });

        $(document).on("click", "#formContinue", function(e) {
            e.preventDefault();
            hideTooltips();
            var currentPage = $('#genericForm div.page:visible').data('pagenum');
            var isFinal = $('#genericForm div.page:visible').data('finalpage');
            resumeErrorList = [];

            // If we're not on the last page, moresend-otpve to the next page
            if (validateForm()) {

                if (isFinal !== 'True') {

                    if(screenGrab) {
                        screenShot(formID, formGUID);
                    }
                    if (saveProgress) {
                        var listID = 0;
                        var authentication = false;
                        var headers = { 'RequestVerificationToken': '7nWwcO8fkKpeEJNnR5-gNnjWpcRAjSi5PP2No6WvmVtbjdyufkEwxJRJRac2gGqHFJUGf-c50688wXCcNB5VRwThCko1:mFwJvvh-M9Sa3Mf9WLAMFm4_yLGrh__s0-7z3sL7CdBFUlapF_sGNy6rcmrVWjVKFHMPIu7ycP3mAyqywJIIE1jQuqU1' }
                        saveForm(formID, formTypeID, currentPage, isFinal, listID, authentication, headers);
                    }

                    // Render custom scripts that have to load on Move Next

                    moveToNextPage(currentPage, false);
                } else {

                    //add confition to not check/send code if we have validated on msisdn change
                    //e.g.formconfig.validateMSISDNonChange
                    if ((has2fa && !haveSent2faCode) && !validateMSISDNWith2FAOnChange) {
                        $('.2fa-input').closest('.questionContainer').show();
                        var el_iti = window.intlTelInput.getInstance($('.mobilePhone')[0]);
                        send2faCode('', el_iti.getNumber(), function (result) {
                            haveSent2faCode = result;
                        });
                    }
                    else {

                        var sbTextFinal = $('#formContinue').html();
                        $('#formContinue').prop('disabled', true);
                        $('#formContinue').attr('data-value',sbTextFinal).html('<img src="/content/img/loadingalt.gif"/>');
                        $('#formBack').prop('disabled', true);
                        $("input[type='checkbox'].checkBoxRequired").prop('disabled', true);

                        try {
                            // Render custom scripts that have to load in preparation for submission
$("input#student_347051").attr("name","PID5834-35924"); $("input#relocation_347049").attr("name","PID5833-35923");
                            $('.mobilePhone').each(function () {
                                if ($.trim($(this).val())) {
                                    var el_iti = window.intlTelInput.getInstance($(this)[0]);
                                    $(this).val(el_iti.getNumber());
                                }
                            });

                            $('.attachmentErrors').each(function() {
                                $(this).html('');
                            });

                            if (validateForm()) {

                                var now = new Date();

                                var modelData = {
                                    model: {
                                        FormID: 1745,
                                        FormTypeID: 57,
                                        ListID: 0,
                                        IgnoreDID36: true,
                                        Fa: false
                                    },
                                    timeZone: moment.tz(moment.tz.guess()).zoneName(),
                                    timeZoneOffset: now.getTimezoneOffset(),
                                    formResult: buildFormResult(currentPage, isFinal)
                                };

                                var diff = (now - startTime) / 1000;
                                sendAnalytics('Submit', 'Form', 'Get Job Alerts', parseInt(diff, 10), hasCustomAnalytics);

                                if(screenGrab) {
                                    screenShot(formID, formGUID);
                                }


                                $.ajax({
                                    type: "POST",
                                    url: '/Form/Submit',
                                    data: JSON.stringify(modelData),
                                    contentType: "application/json",
                                    cache: false,
                                    headers: {
                                        'RequestVerificationToken': 'W_aDa1u0VPih49hO2lIB_ZLCVeRmehklEHZf1Votz2j0XfLQD1ja59iPBhq38fCC8L7Wb-7JvUW-mtzxMQCUKCpHNCY1:7V8LT9JoeOjYhgI1PaxKxsXJwHqzVrjCTnk_Qxijofp12pb_BwJVT_pcPO7KgMW_pY5HdgSCO-BI0Gx2JQDz_yzhE0M1'
                                    },
                                    success: function (responseData) {

                                        var moveNext = false;
                                        if (responseData.success === true)
                                        {
                                            $('#submission_error').html('').hide();
                                            $('#formBack, .formInfo, #formContinue').hide();
                                            moveNext = true;
                                            sendAnalytics('Submit Success','Form', 'Get Job Alerts', hasCustomAnalytics);
                                            
$('html, body').animate({
    scrollTop: ($('form#genericForm').offset().top)
},1800);                                        }
                                        else
                                        {
                                            $('#submission_error').html(responseData.response).show();
                                            sendAnalytics('Submit Fail','Form', 'Get Job Alerts', hasCustomAnalytics);
                                            if(hasRecaptcha)
                                                grecaptcha.reset();
                                        }

                                        if (moveNext === true) {
                                            $('#submission_result').html(responseData.response);
                                            if (responseData.redirectUrl) {
                                                moveToNextPage(currentPage, true, true, responseData.redirectUrl);
                                            } else {
                                                moveToNextPage(currentPage, true);
                                            }
                                        }
                                    },
                                    error: function (jqXHR, ex) {
                                        $('#submissionResult').html("An unexpected error has occurred");
                                        moveToNextPage(currentPage,false);
                                        if(hasRecaptcha)
                                            grecaptcha.reset();
                                    },
                                    complete: function () {
                                        $('#formContinue').prop('disabled', false).html(sbTextFinal);
                                        $('#formBack').prop('disabled', false);
                                        $("input[type='checkbox'].checkBoxRequired").prop('disabled', false);
                                    }
                                });
                            } else {
                                $('#formContinue').prop('disabled', false).html(sbTextFinal);
                                $('#formBack').prop('disabled', false);
                                $("input[type='checkbox'].checkBoxRequired").prop('disabled', false);
                            }


                        } catch (e) {

                            $('#formContinue').prop('disabled', false);
                            $('#formBack').prop('disabled', false);
                            $("input[type='checkbox'].checkBoxRequired").prop('disabled', false);
                        }
                    }
                }
            } else {
                validator.errorList = validator.errorList.concat(resumeErrorList);
                if(typeof validator.errorList[0] != "undefined") {
                    window.scroll(0,$(validator.errorList[0].element).closest(".questionContainer").offset().top - 10);
                    for (var i=0;i<validator.errorList.length;i++){
                        var el = validator.errorList[i].element;
                        if($(el).hasClass("error") && $(el).hasClass("required")) {
                            //handle showing errors on DK ddls
                        }
                    }
                }
                for (var x=0;x<validator.successList.length;x++){
                    var vel = validator.successList[x];
                    if($(vel).hasClass("valid") && $(vel).hasClass("required"))
                    {
                        //handle clearing errors on DK ddls
                    }
                }
            }
        });

        $(document).on("click", ".openResume", function (e) {
            e.preventDefault();
            var el = $(this);
            var asbid = el.data("resume-blob-id");
            $.ajax({
                type: "GET",
                url: "/Form/GetSubscriberResume?azureBlobId=" + asbid,
                cache: false,
                success: function (data) {
                    if (data.Success === true) {
                        $('#CandidatePageResumeWindow').bPopup({
                            opacity: 0.6,
                            scrollBar: false,
                            positionStyle: 'fixed',
                            onOpen: function() {
                                $("#CandidatePageResumeWindow div.container").html(data.ResumeHtml);
                            },
                            onClose: function() {
                                $("#CandidatePageResumeWindow div.container").empty();
                            }
                        });
                    }
                }
            });
        });

        $(document).on("click", ".deleteResume", function (e) {
            var btn = $(this);
            var i = btn.find("i");
            i.removeClass("fa-trash").addClass("fa-spinner fa-spin");
            $("#confirmDeleteResume").attr("data-srid", btn.attr("data-srid"));

            $('#CandidatePageResumeDelConfirmWindow').bPopup({
                opacity: 0.6,
                scrollBar: false,
                positionStyle: 'fixed',
                onClose: function() {
                    $(".deleteResume i").removeClass("fa-spinner fa-spin").addClass("fa-trash");
                }
            });
        });
        $(document).on("click", "#confirmDeleteResume", function (e) {
            $('#CandidatePageResumeDelConfirmWindow').bPopup({scrollBar:false}).close();
            var btn = $(this);
            var srid = btn.attr("data-srid");
             $.ajax({
                type: "POST",
                url: "/Form/DeleteSubscriberResume/"+srid,
                cache: false,
                success: function (data) {
                    if(data.success===true) {
                        var srItem = $("#resumeListing").find("div[data-srid='"+srid+"']");
                        if(srItem.length>0)
                            srItem.remove();
                        if($("#resumeListing div.resumeItem").length===0)
                            $("#resumeListHeader, #resumeListing").hide();

                    }
                },
                complete: function() {

                }
            });
        });

        // Render custom scripts that have to load on document load complete
var locationInput = document.getElementsByClassName('jobsearch_location');
if (locationInput.length != 0) {
    locationAutoComplete(document.getElementById("customlocation"), 10, null, parseAddress, 500, ["CAN"]);

    function parseAddress() {
        if (!currentLocation) {
            getLocationDetails(document.getElementById("customlocation").value).then((details) => {
                currentLocation = details;
                document.getElementById('searchLat').value = currentLocation.lat;
                document.getElementById('searchLon').value = currentLocation.long;

            })
        }
        else {
            document.getElementById('searchLat').value = currentLocation.lat;
            document.getElementById('searchLon').value = currentLocation.long;
        }
    }
}
$("input[name^='PID5834']").attr("name","PID5834"); $("input[name^='PID5833']").attr("name","PID5833");$(".k-switch-label-off").text("No");$(".k-switch-label-on").text("Yes");$("#genericFormBtnContainer .large-3").removeClass("large-3").addClass("medium-6");
        var password = document.getElementById('password');
        if (password != null) {
            var passwordStrength = {
                0: "Worst",
                1: "Very Weak",
                2: "Weak",
                3: "Good",
                4: "Strong"
            }
            var meter = document.getElementById('password-strength-meter');
            var psScore = document.getElementById('password-strength-score');
            var psFeedback = document.getElementById('password-strength-feedback');

            password.addEventListener('input', function () {
                var val = password.value;
                var result = zxcvbn(val);

                meter.value = result.score;

                if (val !== "") {
                    meter.style.display = "block";
                    psScore.innerHTML = String.format("Password strength: {0}", passwordStrength[result.score]);
                    if (result.score < 4 && result.feedback.warning != "" && result.feedback.suggestions != "") {
                        psFeedback.innerHTML = String.format("Suggestions: {0}<br/>{1}", result.feedback.warning, result.feedback.suggestions);
                    } else {
                        psFeedback.innerHTML = "";
                    }
                }
                else {
                    meter.style.display = "none";
                    psScore.innerHTML = "";
                    psFeedback.innerHTML = "";
                }
            });
        }

        //$(document).on("click", "#applyRenderPopup", function (e) {
        //    e.preventDefault();
        //    $('#OnePageApplyDataPrivacyPopupContentWindow').bPopup({ escClose: false, modalClose: false, opacity: 0.6, positionStyle: 'fixed' });
        //});

        mobilePhoneInputs.each(function () {
            var mcontainer = $(this).closest('.mobileContainer');
            mcontainer.append('<label id="mobileError-msg" class="validation-summary-invalid hide"><i class="fa fa-times"></i>' + "Invalid" + '</label>');
            //createPhoneInput($(this)[0], $(this).closest('.mobileContainer').find("#mobileError-msg")[0], _pc, _oc);
            createPhoneInput($(this)[0], null, _pc, _oc);
        });

        $("select.retrieveCountry").change(function () {
            if (refreshProvinceDelegate == null && $("select.retrieveState").length > 0) {
                var countryEl = $(this);
                var stateEl = $("select.retrieveState");
                refreshProvinceDelegate = debounceFunction(() => RefreshProvince(countryEl, stateEl), 500);
            }
            refreshProvinceDelegate()
        });

        if ($("select.retrieveCountry").val()) {
            RefreshProvince($("select.retrieveCountry"), $("select.retrieveState"))
        }
    });
    $(window).on("load", function() {
        $(".CandidateProfileForm input[type=text], .CandidateProfileForm input[type=password], .CandidateProfileForm textarea, .CandidateProfileForm select:not([multiple])").each(function() {
            $(this).rules('add', {
                invalidateHtmlTags: true,
                invalidateEncodedHtmlTags:true
            });
        });


    });