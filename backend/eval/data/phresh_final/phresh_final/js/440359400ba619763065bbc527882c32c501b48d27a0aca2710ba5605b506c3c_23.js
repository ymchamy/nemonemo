async function fetchJWT(shopUrl, customerId) {
    try {
      const response = await fetch(`https://saasler-impact.herokuapp.com/api/v1/advocate_widget_jwt?customer_id=${customerId}&shop_url=${shopUrl}`);

      const data = await response.json();

      window.impactToken = data.jwt;

      console.log("IMPACT JWT: " + data.jwt)
    } catch (error) {
      console.error("Error fetching data: ", error);
    }
  }

  const shopUrl = Shopify.shop;
  const customerId = __st.cid;

  fetchJWT(shopUrl, customerId).then(() => {
    const uttUrl = "https://utt.impactcdn.com/A4943394-a38e-422c-8103-2ad59d0ef5341.js";

    (function(a,b,c,d,e,f,g){e['ire_o']=c;e[c]=e[c]||function(){(e[c].a=e[c].a||[]).push(arguments)};f=d.createElement(b);g=d.getElementsByTagName(b)[0];f.async=1;f.src=a;g.parentNode.insertBefore(f,g);})(`${uttUrl}`,'script','ire',document,window); ire('identify');
  });

  console.log(window.impactToken);