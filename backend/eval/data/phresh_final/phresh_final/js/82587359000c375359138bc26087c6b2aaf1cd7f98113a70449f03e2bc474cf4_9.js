var locationInput = document.getElementsByClassName('jobsearch_location');
        if (locationInput.length != 0) {
            let queryCountryCodes = "".split(',');
            locationAutoComplete(document.getElementById("location"), 10, null, parseAddress, 500, queryCountryCodes);

            function parseAddress() {
                if (!currentLocation) {
                    getLocationDetails(document.getElementById("location").value).then((details) => {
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