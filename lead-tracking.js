(() => {
  "use strict";
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented) return;
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!link || !/^tel:/i.test(link.getAttribute("href") || "") || typeof window.gtag !== "function") return;
    window.gtag("event", "click_to_call");
  });
})();
