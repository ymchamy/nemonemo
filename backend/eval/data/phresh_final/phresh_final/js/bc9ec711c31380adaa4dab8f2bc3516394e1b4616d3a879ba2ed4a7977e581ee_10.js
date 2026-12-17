window.addEventListener('load', function () {
    setTimeout(function () {
      if (typeof et_pb_smooth_scroll !== "undefined") {
        console.log("Re-triggering Divi sticky header spacing...");
        window.dispatchEvent(new Event('resize'));
      }
    }, 500);
  });