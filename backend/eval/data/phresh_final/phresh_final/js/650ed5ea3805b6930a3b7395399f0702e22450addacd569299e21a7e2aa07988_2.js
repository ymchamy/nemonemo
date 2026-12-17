// Uncomment the below line to only use local copies of Esri API files. This is done automatically in the Geocortex Mobile App Framework.
        //var geocortexUseLocalEsriApi = true;
        var viewerConfig = {
            "configurations": {
                "default": "/Geocortex/Essentials/EXT/REST/sites/MapShareVic/viewers/PublicSite/virtualdirectory/Resources/Config/Default/" + shellName + ".json.js"
            },
            "viewerConfigUri": null
        };
        new geocortex.essentialsHtmlViewer.ViewerLoader().loadAndInitialize();