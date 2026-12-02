/* Contents panel of long pages: folded on narrow screens, and the current section highlighted. */
(function () {
  "use strict";
  var toc = document.querySelector(".doc-toc details");
  if (!toc) return;
  if (!window.matchMedia("(min-width: 1080px)").matches) toc.removeAttribute("open");
  var links = Array.prototype.slice.call(toc.querySelectorAll("a[href^='#']"));
  var targets = links.map(function (a) { return document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1))); });
  if (!("IntersectionObserver" in window)) return;
  var current = null;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var i = targets.indexOf(e.target);
      if (i < 0) return;
      if (current) current.classList.remove("is-active");
      current = links[i];
      current.classList.add("is-active");
    });
  }, { rootMargin: "-10% 0px -80% 0px" });
  targets.forEach(function (t) { if (t) io.observe(t); });
})();
