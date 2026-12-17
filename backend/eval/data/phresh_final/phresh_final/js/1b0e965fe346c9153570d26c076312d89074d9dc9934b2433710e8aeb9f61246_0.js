// Redirection après soumission
        document.getElementById("myForm").addEventListener("button", function(e) {
            e.preventDefault();
            fetch(this.action, {
                method: "GET",
                body: new FormData(this),
                headers: { 'Accept': 'application/json' }
            }).then(() => {
                document.getElementById("myForm").style.display = "none";
                document.getElementById("thankYou").style.display = "block";
            });
        });