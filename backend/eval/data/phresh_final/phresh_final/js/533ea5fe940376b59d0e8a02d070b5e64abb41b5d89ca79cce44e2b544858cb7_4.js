var SWFUpload;
        	SWFUpload = function(settings) {
        		this.initUpload(settings);
       	    };
           
            SWFUpload.prototype.initUpload = function(userSettings) {
            	try {
            		this.customSettings = {};	
            		this.settings = {};
            		this.eventQueue = [];
            		this.initSettings1(userSettings);
            	} catch (ex) {
            		throw ex;
            	}
            };
            SWFUpload.prototype.initSettings1 = function (userSettings) {
            	this.ensureDefault = function(settingName, defaultValue) {
            		var setting = userSettings[settingName];
            		if (setting != undefined) {
            			this.settings[settingName] = setting;
            		} else {
            			this.settings[settingName] = defaultValue;
            		}
            	};
            
            	this.ensureDefault("upload_url", "");
            	this.ensureDefault("file_post_name", "Filedata");
            	this.ensureDefault("post_params", {});
            
            	this.ensureDefault("file_types", "*.*");
            	this.ensureDefault("file_types_description", "All Files");
            	this.ensureDefault("file_size_limit", 0);	
            	this.ensureDefault("file_upload_limit", 0);
            	this.ensureDefault("file_queue_limit", 0); 
                this.ensureDefault("custom_settings", {});
	            this.customSettings = this.settings.custom_settings;
            }