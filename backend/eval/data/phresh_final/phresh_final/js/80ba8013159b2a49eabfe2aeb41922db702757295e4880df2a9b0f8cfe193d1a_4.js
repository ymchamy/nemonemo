(function () {
          var ppidValues = [];
          document.cookie.split("; ")
            .some(function (item) {
              var kvArray = item.split("=");
              if (kvArray[0] === "__said" && typeof kvArray[1] === "string") {
                ppidValues = decodeURIComponent(kvArray[1]).split(".");
                return true;
              } else {
                return false;
              }
            });

          var ppid = getValidPpid(ppidValues);
          if (ppid) {
            window.__said = ppid;
          } else {
            window.addEventListener("DOMContentLoaded", function () {
              issue();
            });
          }

          function getValidPpid(ppidValues) {
            if (!ppidValues.length) return null;

            var ppid = ppidValues[0];
            var version = ppidValues[1];
            var expirationTime = ppidValues[2];

            return validate(ppid, version, expirationTime) ? ppid : null;
          }

          function validate(ppid, version, expirationTime) {
            return (
              ppid &&
              version >= 20220601 &&
              (new Date().getTime() / 1000) < parseInt(expirationTime, 10)
            );
          }

          function issue() {
            var request = new XMLHttpRequest();
            request.timeout = 5000;
            request.onreadystatechange = function () {
              if (request.readyState === XMLHttpRequest.DONE && request.status === 200) {
                console.log("PPID was successfully issued.");
              }
            };
            request.open("GET", "https://www.zakzak.co.jp/module/apis/ad/id/issue");
            request.withCredentials = true;
            request.send();
          }
        })();