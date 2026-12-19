/* Digital Marketing — White Professional 3D motion layer (19 Dec 2026)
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
      span.style.animationDelay = (i * 120) + "ms, " + (1100 + i * 160) + "ms, 0ms";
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
    var services = ["Wedding Invitation", "Shop Website", "Excel Service"];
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
    }, 2000);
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
      var start = null, duration = 1500;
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
    if (reduced) return;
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
            "translateY(-9px) perspective(950px) rotateX(" + ((0.5 - y) * 9).toFixed(2) +
            "deg) rotateY(" + ((x - 0.5) * 9).toFixed(2) + "deg)";
        }
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });
  }


  /* ---------- Hero 3D parallax (mouse + touch) ---------- */
  var heroVisual = document.getElementById("heroVisual");
  if (heroVisual && !reduced) {
    var heroSection = document.querySelector(".hero");
    function heroTilt(clientX, clientY) {
      var r = heroVisual.getBoundingClientRect();
      var x = (clientX - r.left) / r.width - 0.5;
      var y = (clientY - r.top) / r.height - 0.5;
      heroVisual.style.animation = "none";
      heroVisual.style.transform =
        "perspective(1100px) rotateX(" + (-y * 10).toFixed(2) + "deg) rotateY(" +
        (x * 12).toFixed(2) + "deg) translateY(-4px)";
    }
    if (heroSection) {
      heroSection.addEventListener("pointermove", function (e) { heroTilt(e.clientX, e.clientY); }, { passive: true });
      heroSection.addEventListener("pointerleave", function () {
        heroVisual.style.transform = ""; heroVisual.style.animation = "";
      });
    }
  }

  /* ---------- Sample Live Preview modal (view-only) ---------- */
  var modal = document.getElementById("previewModal");
  var frame = document.getElementById("previewFrame");
  var previewTitle = document.getElementById("previewTitle");
  function openPreview(file, title) {
    if (!modal || !frame) return;
    previewTitle.textContent = title || "Sample Preview";
    frame.src = file; /* lazy: loads only on click */
    modal.classList.add("open");
    document.body.classList.add("modal-open");
  }
  function closePreview() {
    if (!modal || !frame) return;
    modal.classList.remove("open");
    document.body.classList.remove("modal-open");
    frame.src = "about:blank";
  }
  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-sample]") : null;
    if (btn) {
      e.preventDefault();
      openPreview(btn.getAttribute("data-sample"), btn.getAttribute("data-sample-title"));
      return;
    }
    if (e.target === modal) closePreview();
  });
  var closeBtn = document.getElementById("previewClose");
  if (closeBtn) closeBtn.addEventListener("click", closePreview);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closePreview();
  });
  if (modal) {
    ["contextmenu", "selectstart", "dragstart"].forEach(function (ev) {
      modal.addEventListener(ev, function (e) { e.preventDefault(); }, { capture: true });
    });
  }

  /* Fail-safe: content shows even if IntersectionObserver fails */
  function checkReveal() {
    document.querySelectorAll(".reveal:not(.in-view)").forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92 && r.bottom > 0) {
        el.classList.add("in-view");
        countUpPrices(el);
      }
    });
  }
  window.addEventListener("scroll", checkReveal, { passive: true });
  window.addEventListener("resize", checkReveal);
  setTimeout(checkReveal, 350);
  setTimeout(checkReveal, 1400);
  setInterval(checkReveal, 900);

  function armAll() { armReveal(); armCards(); checkReveal(); }
  armAll();
  /* Dynamic grids (services/plans/demos/FAQ) render after load and on
     admin preview updates: re-arm whenever the page content changes. */
  var pending = null;
  new MutationObserver(function () {
    clearTimeout(pending);
    pending = setTimeout(armAll, 120);
  }).observe(document.body, { childList: true, subtree: true });
})();
