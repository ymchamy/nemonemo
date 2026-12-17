function InitCmsShellPage() {
        var shellModel = { CurrentContentItem: null };
            
                shellModel = {"CurrentContentItem":{"Title":"Sign In","ContentKey":51,"VariantKey":4601,"ActiveKey":51,"IsRootVariant":false,"ContentItemId":"e13fff4a-5f40-f011-a5f1-000d3aa6421f","AllowPublish":true,"CanEdit":true,"ActiveExperimentId":null,"CompletedExperimentId":null,"ExperimentMetric":"","ExperimentStatus":"","ExperimentName":"","ExperimentStatusMessage":"","ExperimentOriginalContentKey":0,"ExperimentClickTrackingSelector":"","ExperimentVariants":[],"FuturePublish":null,"Rollback":null,"States":[{"LanguageId":null,"Language":"","HasPersonaSpecificContent":false,"PersonaId":null,"Persona":"","HasDeviceSpecificContent":false,"DeviceType":null,"PublishOn":"3/1/2024 7:27:14 PM +00:00","FuturePublishOn":null,"Rollback":null,"IsUnpublished":false,"IsWaitingForApproval":false,"IsLinked":false},{"LanguageId":"a26095ef-c714-e311-ba31-d43d7e4e88b2","Language":"US English","HasPersonaSpecificContent":false,"PersonaId":"d06988c0-9358-4dbb-aa3d-b7be5b6a7fd9","Persona":"Default","HasDeviceSpecificContent":false,"DeviceType":"Desktop","PublishOn":"3/1/2024 7:27:14 PM +00:00","FuturePublishOn":null,"Rollback":null,"IsUnpublished":false,"IsWaitingForApproval":false,"IsLinked":false}]}};
            
        insite.incontext.setup({
            contentMode: "Viewing",
            cmsShellLoadUrl: "/ContentAdmin/Shell?resetPersona=True#frameUrl=/MyAccount/SignIn?returnUrl=%2fbradyserve-about",
            cmsShellLoadUrlWithoutPersona: "/ContentAdmin/Shell/#frameUrl=/MyAccount/SignIn?returnUrl=%2fbradyserve-about",
            shellModel: shellModel
        });
    }
        
            document.addEventListener("DOMContentLoaded", function(event) {
                jQuery(function() {
                    window.InitCmsShellPage();
                });
            });