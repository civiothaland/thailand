/* CiViO nav-pro: sliding hover pill + current-section marker. Additive; main.js still owns open/close. */
(() => {
  "use strict";
  const nav = document.querySelector(".main-nav");
  if (!nav) return;
  const mq = window.matchMedia("(min-width:981px)");
  const ind = document.createElement("span");
  ind.className = "np-ind";
  ind.setAttribute("aria-hidden", "true");
  nav.prepend(ind);

  const items = Array.from(nav.querySelectorAll(":scope > a:not(.nav-contact), :scope > .nav-dropdown > .nav-dropdown-toggle"));

  const place = (el) => {
    if (!mq.matches || !el) { ind.style.opacity = "0"; return; }
    const n = nav.getBoundingClientRect(), r = el.getBoundingClientRect();
    const wasHidden = ind.style.opacity !== "1";
    if (wasHidden) ind.classList.add("np-snap");
    ind.style.width = r.width + "px";
    ind.style.height = r.height + "px";
    ind.style.transform = "translate(" + (r.left - n.left) + "px," + (r.top - n.top) + "px)";
    if (wasHidden) { void ind.offsetWidth; ind.classList.remove("np-snap"); }
    ind.style.opacity = "1";
  };
  items.forEach((el) => {
    el.addEventListener("mouseenter", () => place(el));
    el.addEventListener("focus", () => place(el));
  });
  nav.addEventListener("mouseleave", () => { ind.style.opacity = "0"; });
  nav.addEventListener("focusout", (e) => { if (!nav.contains(e.relatedTarget)) ind.style.opacity = "0"; });

  /* ---- current page / section ---- */
  const byHref = (frag) => items.find((a) => a.tagName === "A" && (a.getAttribute("href") || "").endsWith(frag));
  const toggle = nav.querySelector(".nav-dropdown-toggle");
  const setCurrent = (el) => {
    items.forEach((i) => { i.classList.toggle("is-current", i === el); if (i.tagName === "A") { if (i === el) i.setAttribute("aria-current", "location"); else i.removeAttribute("aria-current"); } });
  };
  const path = location.pathname.split("/").pop() || "index.html";
  if (path.startsWith("product-")) setCurrent(toggle);
  else if (path.startsWith("activit")) setCurrent(byHref("activities.html"));
  else if (path.startsWith("article-") || path.startsWith("news-")) setCurrent(byHref("#articles"));
  else {
    const map = [["story", byHref("#story")], ["products", toggle], ["farm", byHref("#farm")], ["credibility", byHref("#credibility")], ["articles", byHref("#articles")]]
      .map(([id, el]) => [document.getElementById(id), el]).filter(([s, el]) => s && el);
    if (map.length) {
      let tick = false;
      const spy = () => {
        tick = false;
        const line = window.innerHeight * 0.4;
        let cur = null;
        map.forEach(([s, el]) => { const r = s.getBoundingClientRect(); if (r.top <= line && r.bottom > line) cur = el; });
        setCurrent(cur);
      };
      window.addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(spy); } }, { passive: true });
      spy();
    }
  }
})();
