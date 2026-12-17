(function () {
            (function () {
                var appSecureProfile = angular.module('appSecureProfile');
                var initInjector = angular.injector(['ng']);
                var $http = initInjector.get('$http');

                return $http.get('wa.json').then(function (response) {
                    appSecureProfile.constant('waConfig', response.data.wa);
                });
            })()
                .then(function () {
                    angular.bootstrap(document.body, ['appSecureProfile'], { strictDi: true });
                });
        })();