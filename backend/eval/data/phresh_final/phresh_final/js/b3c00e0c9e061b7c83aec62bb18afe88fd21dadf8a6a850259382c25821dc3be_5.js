function encode() {
  document.querySelector("#UserName").value = encodeURIComponent(
    document.querySelector("#UserName").value
  );
  document.querySelector("#Password").value = encodeURIComponent(
    document.querySelector("#Password").value
  );
}