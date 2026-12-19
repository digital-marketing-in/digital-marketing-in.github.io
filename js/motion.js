/* Digital Marketing — Black Premium motion layer (19 Dec 2026)
   Smooth reveal, hero text animation, rotating service word,
   price count-up, card glow/tilt and scroll progress.
   Does not touch admin login, database or order logic. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  /* ---------- Scroll progress bar ---------- */
  var bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  function updateProgress() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  /* ---------- Hero title: word-by-word rise ---------- */
  var heroTitle = document.getElementById("heroTitle");
  function splitHeroTitle() {
    if (!heroTitle || heroTitle.querySelector(".hero-word")) return;
    var words = heroTitle.textContent.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;
    heroTitle.textContent = "";
    words.forEach(function (word, i) {
      var span = document.createElement("span");
      span.className = "hero-word";
      span.textContent = word;
      span.style.animationDelay = (i * 90) + "ms";
      heroTitle.appendChild(span);
      heroTitle.appendChild(document.createTextNode(" "));
    });
  }
  if (heroTitle) {
    splitHeroTitle();
    /* Admin preview / database render replaces the text: re-split it. */
    new MutationObserver(function () {
      if (!heroTitle.querySelector(".hero-word")) splitHeroTitle();
    }).observe(heroTitle, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- Rotating service word ---------- */
  var rotating = document.getElementById("rotatingWord");
  if (rotating && !reduced) {
    var services = ["Wedding Invitation", "Shop Website", "Excel Dashboard", "Data Cleaning"];
    var idx = 0;
    setInterval(function () {
      rotating.classList.remove("flip-in");
      rotating.classList.add("flip-out");
      setTimeout(function () {
        idx = (idx + 1) % services.length;
        rotating.textContent = services[idx];
        rotating.classList.remove("flip-out");
        rotating.classList.add("flip-in");
      }, 340);
    }, 2600);
  }

  /* ---------- Scroll reveal with stagger ---------- */
  var revealSelector = [
    ".section-header", ".service-card", ".pricing-card", ".demo-card",
    ".step-card", ".faq-item", ".order-wrapper", ".excel-box",
    ".hero-visual", ".card", ".order-card"
  ].join(",");
  var observer = null;
  if (!reduced && "IntersectionObserver" in window) {
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
          countUpPrices(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  }
  function armReveal() {
    document.querySelectorAll(revealSelector).forEach(function (el) {
      if (el.dataset.revealArmed) return;
      el.dataset.revealArmed = "1";
      if (reduced || !observer) { countUpPrices(el); return; }
      el.classList.add("reveal");
      var siblings = el.parentElement
        ? Array.prototype.filter.call(el.parentElement.children, function (c) {
            return c.matches && c.matches(revealSelector);
          })
        : [el];
      var pos = Math.max(0, siblings.indexOf(el));
      el.style.setProperty("--reveal-delay", Math.min(pos, 5) * 110 + "ms");
      if (el.classList.contains("excel-box") || el.classList.contains("order-wrapper")) {
        el.classList.add("reveal-zoom");
      }
      observer.observe(el);
    });
  }

  /* ---------- Price count-up (₹400, ₹1,200 ...) ---------- */
  function countUpPrices(scope) {
    if (reduced || !scope.querySelectorAll) return;
    scope.querySelectorAll(".plan-price").forEach(function (el) {
      if (el.dataset.counted) return;
      var match = el.textContent.replace(/,/g, "").match(/₹\s*(\d+)/);
      if (!match) return;
      el.dataset.counted = "1";
      var target = parseInt(match[1], 10);
      var start = null, duration = 1100;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = "₹" + Math.round(target * eased).toLocaleString("en-IN");
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  /* ---------- Card glow follows cursor + gentle tilt ---------- */
  function armCards() {
    if (!finePointer || reduced) return;
    document.querySelectorAll(".service-card,.pricing-card,.demo-card,.step-card").forEach(function (card) {
      if (card.dataset.tiltArmed) return;
      card.dataset.tiltArmed = "1";
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", (x * 100) + "%");
        card.style.setProperty("--my", (y * 100) + "%");
        if (card.classList.contains("in-view") || !card.classList.contains("reveal")) {
          card.style.transform =
            "translateY(-8px) perspective(900px) rotateX(" + ((0.5 - y) * 5).toFixed(2) +
            "deg) rotateY(" + ((x - 0.5) * 5).toFixed(2) + "deg)";
        }
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });
  }

  function armAll() { armReveal(); armCards(); }
  armAll();
  /* Dynamic grids (services/plans/demos/FAQ) render after load and on
     admin preview updates: re-arm whenever the page content changes. */
  var pending = null;
  new MutationObserver(function () {
    clearTimeout(pending);
    pending = setTimeout(armAll, 120);
  }).observe(document.body, { childList: true, subtree: true });
})();
