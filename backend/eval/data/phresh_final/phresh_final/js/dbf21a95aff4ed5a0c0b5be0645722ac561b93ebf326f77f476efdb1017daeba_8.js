// <![CDATA[
  /* Collapse Functionality */
  const headerSearchCollapseEl = document.getElementById("hrchboxCollapse");
  const headerSearchCollapse = new bootstrap.Collapse(headerSearchCollapseEl, {
    toggle: false,
  });
  if (searchBoxShow == 1) headerSearchCollapseEl.classList.add("show");
  window.addEventListener("resize", headerSearchCollapseHandler);
  headerSearchCollapseHandler();
  function headerSearchCollapseHandler() {
    if (headerSearchCollapseEl.classList.contains("show")) return;
    // Always add "show" class to keep it open on Desktop screens
    if (window.matchMedia("(min-width: 991px)").matches) {
      headerSearchCollapseEl.classList.add("show");
    }
  }
// ]]>