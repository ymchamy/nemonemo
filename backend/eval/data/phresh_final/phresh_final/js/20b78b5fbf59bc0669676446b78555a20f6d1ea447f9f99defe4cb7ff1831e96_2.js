const adContainerTitle = document.getElementById("mp_lazy_ad_title");
    const adObserverTitle = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
            // This is the simplified ad unit code, WITHOUT the adsbygoogle.js script tag
            const adUnitHTML = '<ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-8283372288482468" data-ad-slot="4420571407" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle = window.adsbygoogle || []).push({});<\/script>';
            adContainerTitle.innerHTML = adUnitHTML;
            adObserverTitle.unobserve(adContainerTitle);
        }
    }, { rootMargin: "250px 0px" });
    adObserverTitle.observe(adContainerTitle);