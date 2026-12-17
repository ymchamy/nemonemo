document.title = "BradyServe | Log In to BradyServe";

    document.getElementById("ogTitle").setAttribute("content", "BradyServe | Log In to BradyServe");

    if ("" === "") {
        document.getElementById("ogImage").setAttribute("content", "");
    } else if (false) {
        document.getElementById("ogImage").setAttribute("content", "");
    } else {
        document.getElementById("ogImage").setAttribute("content", window.location.protocol.toLowerCase() + "//" + window.location.host.toLowerCase() + "");
    }

    if ("" === "") {
        document.getElementById("ogUrl").setAttribute("content", "https://www.bradyserve.com/myaccount/signin");
    } else if (false) {
        document.getElementById("ogUrl").setAttribute("content", "");
    } else {
        document.getElementById("ogUrl").setAttribute("content", window.location.protocol.toLowerCase() + "//" + window.location.host.toLowerCase() + "");
    }