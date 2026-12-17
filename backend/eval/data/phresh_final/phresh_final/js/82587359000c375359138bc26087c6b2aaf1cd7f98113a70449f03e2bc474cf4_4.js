var questionDependencies = {};
    var questionElementDependencies = {};
    var negativeQuestionElementDependencies = {};
    var elementDependencies = {};
    var questionGroupDependencies = {};
    var questionSectionDependencies = {};
    var negativeQuestionSectionDependencies = {};
    var sgMap = {};
    var msMap = {};
    var requiredAttachments = [];
    var mobileInputIsOptional = 'False' == 'True';
    var qd = [{"FormQuestionOptionID":527549,"Values":[{"Value":"Industrial Engineering","OptionID":527589,"Label":"Industrial Engineering","Sequence":0},{"Value":"Buildings \u0026 Systems","OptionID":527590,"Label":"Buildings \u0026 Systems","Sequence":1},{"Value":"Automotive Engineering","OptionID":527592,"Label":"Automotive Engineering","Sequence":3}]},{"FormQuestionOptionID":527556,"Values":[{"Value":"Engineering","OptionID":527591,"Label":"Engineering","Sequence":2},{"Value":"Airlines","OptionID":527593,"Label":"Airlines","Sequence":5},{"Value":"Finance","OptionID":527594,"Label":"Finance","Sequence":6},{"Value":"Human Resources","OptionID":527595,"Label":"Human Resources","Sequence":7},{"Value":"Information Technology","OptionID":527596,"Label":"Information Technology","Sequence":8},{"Value":"Marketing","OptionID":527597,"Label":"Marketing","Sequence":9},{"Value":"Sales","OptionID":527598,"Label":"Sales","Sequence":10}]},{"FormQuestionOptionID":527559,"Values":[{"Value":"Mechanic/Technician - Automotive","OptionID":527599,"Label":"Mechanic/Technician - Automotive","Sequence":11},{"Value":"Mechanic/Technician - Aircraft","OptionID":527600,"Label":"Mechanic/Technician - Aircraft","Sequence":12},{"Value":"Mechanic/Technician - Buildings/Systems","OptionID":527601,"Label":"Mechanic/Technician - Buildings/Systems","Sequence":13}]}];
    for (var i = 0; i < qd.length; i++) {
        questionDependencies[qd[i].FormQuestionOptionID] = qd[i].Values;
    }

    var qed = [{"FormQuestionOptionID":527549,"FormElementIDs":[43939]},{"FormQuestionOptionID":527556,"FormElementIDs":[43939]},{"FormQuestionOptionID":527559,"FormElementIDs":[43939]}];
    for (var i = 0; i < qed.length; i++) {
        questionElementDependencies[qed[i].FormQuestionOptionID] = qed[i].FormElementIDs;
    }

    var nqed = [];
    for (var i = 0; i < nqed.length; i++) {
        negativeQuestionElementDependencies[nqed[i].FormQuestionOptionID] = nqed[i].FormElementIDs;
    }

    var ed = [];
    for (var i = 0; i < ed.length; i++) {
        elementDependencies[ed[i].FormElementID] = ed[i].ChildElementIDs;
    }

    var qgd = [];
    for (var i = 0; i < qgd.length; i++) {
        questionGroupDependencies[qgd[i].FormQuestionOptionID] = qgd[i].FormGroupIDs;
    }

    var qsd = [];
    for (var i = 0; i < qsd.length; i++) {
        questionSectionDependencies[qsd[i].FormQuestionOptionID] = qsd[i].FormSectionIDs;
    }

    var nqsd = [];
    for (var i = 0; i < nqsd.length; i++) {
        negativeQuestionSectionDependencies[nqsd[i].FormQuestionOptionID] = nqsd[i].FormSectionIDs;
    }
    var sg = [];
    for (var i = 0; i < sg.length; i++) {
        sgMap[sg[i].FormScoringGroupID] = sg[i].Ranges;
    }
    var msm = [{"FormElementID":36139,"Options":[{"FormQuestionOptionID":527539,"Value":"Driver (non-CDL)","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527540,"Value":"Driver\u0027s Assistant/Helper","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527541,"Value":"Tractor Trailer Driver (CDL)","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527542,"Value":"Warehouse/Package Handler","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527543,"Value":"Administrative","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527544,"Value":"Air Operations","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527545,"Value":"Brokerage/Customs","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527546,"Value":"Communications","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527547,"Value":"Consulting","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527548,"Value":"Customer Service","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527549,"Value":"Engineering","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527550,"Value":"Finance \u0026 Accounting","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527551,"Value":"Flight Crew","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527552,"Value":"Flightpath","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527553,"Value":"Freight Forwarding","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527554,"Value":"Human Resources","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527555,"Value":"Information Technology","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527556,"Value":"Intern/Co-op","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527557,"Value":"Legal/Compliance","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527558,"Value":"Marketing","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527559,"Value":"Mechanic/Technician","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527560,"Value":"Operations Management","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527561,"Value":"Sales","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527562,"Value":"Security","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527563,"Value":"Supply Chain","Score":null,"IsKnockout":false,"IsPrime":false}]},{"FormElementID":43939,"Options":[{"FormQuestionOptionID":527589,"Value":"Industrial Engineering","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527590,"Value":"Buildings \u0026 Systems","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527592,"Value":"Automotive Engineering","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527591,"Value":"Engineering","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527593,"Value":"Airlines","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527594,"Value":"Finance","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527595,"Value":"Human Resources","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527596,"Value":"Information Technology","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527597,"Value":"Marketing","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527598,"Value":"Sales","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527599,"Value":"Mechanic/Technician - Automotive","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527600,"Value":"Mechanic/Technician - Aircraft","Score":null,"IsKnockout":false,"IsPrime":false},{"FormQuestionOptionID":527601,"Value":"Mechanic/Technician - Buildings/Systems","Score":null,"IsKnockout":false,"IsPrime":false}]}];
    for (var i = 0; i < msm.length; i++) {
        var o = {};
        for (var j = 0; j < msm[i].Options.length; j++) {
            o[msm[i].Options[j].Value] = { FormQuestionOptionID: msm[i].Options[j].FormQuestionOptionID, Score: msm[i].Options[j].Score, IsKnockout: msm[i].Options[j].IsKnockout, IsPrime: msm[i].Options[j].IsPrime}
        }
        msMap[msm[i].FormElementID] = o;
    }
    var formID = 1745;
    var formGUID = "352eda5e-8d0d-40ef-9e93-b355769def7e";
    var formTypeID = 57;
    var formInvertContactConsent = false;



    function isCaptchaChecked() {
        if (reLoaded) {
            if (typeof (grecaptcha) != "undefined") {
                return grecaptcha && grecaptcha.getResponse().length !== 0;
            } else {
                return false;
            }
        } else {
            return false;
        }
    }