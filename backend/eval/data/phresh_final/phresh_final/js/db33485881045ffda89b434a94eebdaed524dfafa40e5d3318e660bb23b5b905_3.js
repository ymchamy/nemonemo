window.addEventListener("load", () => {
    const script = document.createElement('script');
    script.src = "https://web2.production.gyantts.com/gyant-embed.js";
    document.body.appendChild(script);

    
const style = document.createElement('style');
    style.innerHTML = `
      [data-testing-label="collapsed-widget-buttons-container"] button {
        background-color: var(--primary-blue-light-4);
      }`;
    document.head.appendChild(style);

    return new Promise((res, rej) => {
      script.onload = function() {
        var gyant_embed_options = {
          fullScreen: false,
          client: 'gnd-fd',
        };
        GyantWidget.init(gyant_embed_options);
      }
      script.onerror = function () {
        console.log("error on load ayla bot");
      }
    });
  });