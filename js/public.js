(function () {
  "use strict";

  const isPreviewMode = new URLSearchParams(window.location.search).get("preview") === "1";
  let sb = null;
  let state = JSON.parse(JSON.stringify(window.GDS_DEFAULTS));
  let formLoadedAt = Date.now();

  if (window.isSupabaseConfigured() && window.supabase) {
    sb = window.supabase.createClient(
      window.GDS_CONFIG.SUPABASE_URL,
      window.GDS_CONFIG.SUPABASE_ANON_KEY
    );
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function contactEmail() {
    return (state.settings && state.settings.contact_email) || "gopalsolanki769897@gmail.com";
  }

  function mailLink(subject, body) {
    return "mailto:" + contactEmail() +
      "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(body || "");
  }

  function getServiceIcon(iconName) {
    const icons = {
      heart: "&#128141;",
      store: "&#127978;",
      table: "&#128202;",
      globe: "&#127760;",
      sparkles: "&#10024;",
      laptop: "&#128187;"
    };
    return icons[iconName] || "&#10024;";
  }

  function isDarkColor(hex) {
    const m = String(hex || "").trim().match(/^#?([0-9a-f]{6})$/i);
    if (!m) return false;
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) < 60;
  }

  /* English-only guard: old Hinglish DB settings fall back to English defaults */
  function englishSettings(s) {
    const d = window.GDS_DEFAULTS.settings;
    const hinglish = /\b(aur|hai|hain|karo|bharo|aap|ke liye|ek hi jagah|nahi|bhejo)\b/i;
    ["tagline", "hero_subtitle", "excel_price_text", "excel_note"].forEach((k) => {
      if (s[k] && hinglish.test(s[k])) s[k] = d[k];
    });
    return s;
  }

  function applyThemeColors(s) {
    const root = document.documentElement;
    /* White professional theme: ignore old dark DB colors */
    root.style.setProperty("--bg", s.color_bg && !isDarkColor(s.color_bg) ? s.color_bg : "#FFFFFF");
    root.style.setProperty("--navy", s.color_navy && !isDarkColor(s.color_navy) ? s.color_navy : "#0F2143");
    if (s.color_gold) root.style.setProperty("--gold", s.color_gold);
  }

  /* Wedding invitation samples (view-only live preview) */
  const WEDDING_SAMPLES = {
    basic: [
      { file: "samples/basic.html", label: "Basic Sample", title: "Basic Wedding Invitation — Sample Preview", price: "₹400" }
    ],
    standard: [
      { file: "samples/standard.html", label: "Standard Sample", title: "Standard Wedding Invitation — Sample Preview", price: "₹800" }
    ],
    premium: [
      { file: "samples/premium-shiv.html", label: "Premium Sample 1 — Shiv Parvati", title: "Premium Sample 1 — Shiv Parvati", price: "₹1,999" },
      { file: "samples/premium.html", label: "Premium Sample 2 — Ram Mandir English", title: "Premium Sample 2 — Ram Mandir English", price: "₹1,999" }
    ]
  };

  function renderAll() {
    const s = state.settings || window.GDS_DEFAULTS.settings;
    englishSettings(s);
    applyThemeColors(s);

    document.title = `${s.brand_name} — ${s.tagline}`;

    // Offer Banner
    const offerEl = document.getElementById("offerBanner");
    if (s.offer_enabled && s.offer_text) {
      offerEl.style.display = "block";
      document.getElementById("offerBannerText").textContent = s.offer_text;
    } else {
      offerEl.style.display = "none";
    }

    // Brand & Logo
    document.getElementById("navBrandName").textContent = s.brand_name;
    document.getElementById("heroBrandBadge").textContent = s.brand_name;
    document.getElementById("footerBrand").textContent = s.brand_name;
    document.getElementById("footerTagline").textContent = s.tagline;
    document.getElementById("footerText").textContent = s.footer_text;
    document.getElementById("footerEmail").textContent = `Email: ${contactEmail()}`;

    const navLogo = document.getElementById("navLogo");
    const navMono = document.getElementById("navMonogram");
    if (s.logo_url) {
      navLogo.src = s.logo_url;
      navLogo.style.display = "block";
      navMono.style.display = "none";
    } else {
      navLogo.style.display = "none";
      navMono.style.display = "inline-flex";
      navMono.textContent = (s.brand_name || "G").trim().charAt(0).toUpperCase();
    }

    // Hero
    const heroTitleEl = document.getElementById("heroTitle");
    if (heroTitleEl.textContent.trim().replace(/\s+/g, " ") !== String(s.hero_title || "").trim()) {
      heroTitleEl.textContent = s.hero_title;
    }
    document.getElementById("heroSubtitle").textContent = s.hero_subtitle || s.tagline;
    document.getElementById("heroCtaBtn").textContent = s.hero_cta_text || "Order Now";
    document.getElementById("heroFallbackTitle").textContent = s.brand_name;
    document.getElementById("heroFallbackTagline").textContent = s.tagline;

    const heroImg = document.getElementById("heroImage");
    const heroFallback = document.getElementById("heroFallback");
    if (s.hero_image_url) {
      heroImg.src = s.hero_image_url;
      heroImg.style.display = "block";
      heroFallback.style.display = "none";
    } else {
      heroImg.style.display = "none";
      heroFallback.style.display = "block";
    }

    // Email Links
    const generalMail = mailLink(`Enquiry — ${s.brand_name}`, `Hello ${s.brand_name},\nI want to know more about your services.`);
    document.getElementById("heroEmailBtn").href = generalMail;
    document.getElementById("floatingEmailBtn").href = generalMail;

    // Excel Section
    document.getElementById("excelTitle").textContent = s.excel_title || "Excel Service";
    document.getElementById("excelSubtitle").textContent = s.excel_subtitle || "";
    document.getElementById("excelPriceText").textContent = s.excel_price_text || "Email your details for a price quote";
    document.getElementById("excelNote").textContent = s.excel_note || "Note: VBA Macros work is not included.";
    document.getElementById("excelEmailBtn").href = mailLink(
      `Excel Service Enquiry — ${s.brand_name}`,
      `Hello ${s.brand_name},\nI need Excel Service. Here are my details:`
    );

    const excelFeatures = Array.isArray(s.excel_features) ? s.excel_features : [];
    document.getElementById("excelFeatures").innerHTML = excelFeatures
      .map((f) => `<span class="excel-tag">&#10003; ${escapeHtml(f)}</span>`)
      .join("");

    renderServices();
    renderPlans();
    renderDemos();
    renderFaqs();
    populateOrderDropdowns();
  }

  function renderServices() {
    const visibleServices = (state.services || [])
      .filter((x) => x.is_visible !== false)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

    const anchorMap = {
      wedding: "#wedding-plans",
      shop: "#shop-plans",
      excel: "#excel-service"
    };

    document.getElementById("servicesGrid").innerHTML = visibleServices
      .map((srv) => {
        const href = anchorMap[srv.slug] || `#plans-${escapeHtml(srv.slug)}`;
        return `
          <div class="service-card">
            <div class="service-icon">${getServiceIcon(srv.icon)}</div>
            <h3>${escapeHtml(srv.title)}</h3>
            <p>${escapeHtml(srv.short_desc)}</p>
            <div class="service-footer">
              <span>${escapeHtml(srv.starting_price || "View Details")}</span>
              <a href="${href}" class="service-link">Explore &rarr;</a>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderPlanCards(plans, serviceTitle, isWedding) {
    return plans
      .map((p) => {
        const feats = Array.isArray(p.features) ? p.features : [];
        const badgeHtml = p.badge ? `<span class="plan-badge">${escapeHtml(p.badge)}</span>` : "";
        return `
          <div class="pricing-card ${p.is_popular ? "popular" : ""}">
            ${badgeHtml}
            <div class="plan-name">${escapeHtml(p.name)}</div>
            <div class="plan-price">${escapeHtml(p.price)}</div>
            <ul class="plan-features">
              ${feats.map((f) => `<li><span class="check-icon">&#10003;</span><span>${escapeHtml(f)}</span></li>`).join("")}
            </ul>
            <button type="button" class="btn ${p.is_popular ? "btn-gold" : "btn-primary"} select-plan-btn"
              data-service="${escapeHtml(serviceTitle)}"
              data-package="${escapeHtml(p.name)} (${escapeHtml(p.price)})">
              Choose ${escapeHtml(p.name)}
            </button>
            ${isWedding && WEDDING_SAMPLES[String(p.name || "").toLowerCase()] ? WEDDING_SAMPLES[String(p.name).toLowerCase()].map((s) => `
            <button type="button" class="btn btn-outline sample-preview-btn"
              data-sample="${s.file}"
              data-sample-title="${escapeHtml(s.title)}">
              &#9654; Live Preview — ${escapeHtml(s.label)}
            </button>`).join("") + `
            <div class="sample-note">Sample preview only</div>` : ""}
          </div>
        `;
      })
      .join("");
  }

  function renderPlans() {
    const allPlans = (state.plans || [])
      .filter((p) => p.is_visible !== false)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

    const weddingPlans = allPlans.filter((p) => p.service_slug === "wedding");
    const shopPlans = allPlans.filter((p) => p.service_slug === "shop");

    document.getElementById("weddingPlansGrid").innerHTML = renderPlanCards(weddingPlans, "Wedding Invitation Website", true);
    document.getElementById("shopPlansGrid").innerHTML = renderPlanCards(shopPlans, "Shop Website");

    // Any extra custom services added by owner from Admin Panel
    const extraContainer = document.getElementById("extraServicePlansContainer");
    const extraServices = (state.services || []).filter(
      (srv) => srv.is_visible !== false && !["wedding", "shop", "excel"].includes(srv.slug)
    );

    extraContainer.innerHTML = extraServices
      .map((srv) => {
        const srvPlans = allPlans.filter((p) => p.service_slug === srv.slug);
        if (!srvPlans.length) return "";
        return `
          <section id="plans-${escapeHtml(srv.slug)}" class="section section-alt">
            <div class="container">
              <div class="section-header">
                <span class="section-kicker">${escapeHtml(srv.title)}</span>
                <h2>${escapeHtml(srv.title)} Plans</h2>
                <p>${escapeHtml(srv.short_desc)}</p>
              </div>
              <div class="grid-3">${renderPlanCards(srvPlans, srv.title)}</div>
            </div>
          </section>
        `;
      })
      .join("");

    // Wire "Choose Plan" buttons to prefill Order Form
    document.querySelectorAll(".select-plan-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const srvSelect = document.getElementById("orderService");
        const pkgSelect = document.getElementById("orderPackage");
        const targetSrv = btn.getAttribute("data-service");
        const targetPkg = btn.getAttribute("data-package");

        for (let i = 0; i < srvSelect.options.length; i++) {
          if (srvSelect.options[i].value === targetSrv) {
            srvSelect.selectedIndex = i;
            break;
          }
        }
        updatePackageOptions();
        for (let i = 0; i < pkgSelect.options.length; i++) {
          if (pkgSelect.options[i].value === targetPkg) {
            pkgSelect.selectedIndex = i;
            break;
          }
        }
        document.getElementById("order").scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  function renderDemos() {
    const sampleCards = Object.keys(WEDDING_SAMPLES).flatMap((key) => {
      const label = key.charAt(0).toUpperCase() + key.slice(1);
      return WEDDING_SAMPLES[key].map((s) => `
          <div class="demo-card">
            <div class="demo-thumb"><div class="demo-placeholder"><span>Wedding Invitation</span><div>${escapeHtml(s.label)}</div></div></div>
            <div class="demo-body">
              <div class="demo-cat">${label} Plan — ${s.price}</div>
              <h3>${escapeHtml(s.label)}</h3>
              <button type="button" class="btn btn-gold sample-preview-btn"
                data-sample="${s.file}" data-sample-title="${escapeHtml(s.title)}">
                &#9654; Live Preview Dekho
              </button>
              <div class="sample-note">Sample preview only</div>
            </div>
          </div>`);
    }).join("");

    const visibleDemos = (state.demos || [])
      .filter((d) => d.is_visible !== false && d.demo_url && d.demo_url !== "#order" &&
        !/samples\/(basic|standard|premium|premium-shiv)\.html/.test(d.demo_url))
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

    const extraCards = visibleDemos
      .map((d) => {
        const thumb = d.image_url
          ? `<img src="${escapeHtml(d.image_url)}" alt="${escapeHtml(d.title)}" loading="lazy" />`
          : `<div class="demo-placeholder"><span>${escapeHtml(d.category)}</span><div>${escapeHtml(d.title)}</div></div>`;
        const isExternal = /^https?:\/\//i.test(d.demo_url);
        const linkAttr = isExternal ? `href="${escapeHtml(d.demo_url)}" target="_blank" rel="noopener"` : `href="${escapeHtml(d.demo_url)}"`;
        return `
          <div class="demo-card">
            <div class="demo-thumb">${thumb}</div>
            <div class="demo-body">
              <div class="demo-cat">${escapeHtml(d.category)}</div>
              <h3>${escapeHtml(d.title)}</h3>
              <a ${linkAttr} class="btn btn-outline" style="padding:10px 14px; font-size:14px;">View Live Demo &rarr;</a>
            </div>
          </div>
        `;
      })
      .join("");

    document.getElementById("demosGrid").innerHTML = sampleCards + extraCards;
  }

  function renderFaqs() {
    const visibleFaqs = (state.faqs || [])
      .filter((f) => f.is_visible !== false)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

    document.getElementById("faqList").innerHTML = visibleFaqs
      .map(
        (f, idx) => `
          <div class="faq-item ${idx === 0 ? "open" : ""}">
            <button type="button" class="faq-q">
              <span>${escapeHtml(f.question)}</span>
              <span class="faq-toggle">+</span>
            </button>
            <div class="faq-a">${escapeHtml(f.answer)}</div>
          </div>
        `
      )
      .join("");

    document.querySelectorAll(".faq-q").forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.parentElement.classList.toggle("open");
      });
    });
  }

  function populateOrderDropdowns() {
    const srvSelect = document.getElementById("orderService");
    const visibleServices = (state.services || [])
      .filter((x) => x.is_visible !== false)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

    const prevValue = srvSelect.value;
    srvSelect.innerHTML = visibleServices
      .map((s) => `<option value="${escapeHtml(s.title)}" data-slug="${escapeHtml(s.slug)}">${escapeHtml(s.title)}</option>`)
      .join("");

    if (prevValue) srvSelect.value = prevValue;
    updatePackageOptions();
  }

  function updatePackageOptions() {
    const srvSelect = document.getElementById("orderService");
    const pkgSelect = document.getElementById("orderPackage");
    const selectedOpt = srvSelect.options[srvSelect.selectedIndex];
    const slug = selectedOpt ? selectedOpt.getAttribute("data-slug") : "";

    if (slug === "excel") {
      pkgSelect.innerHTML = `<option value="Custom Excel Quote (Email)">Custom Excel Quote (Email)</option>`;
      return;
    }

    const matchingPlans = (state.plans || [])
      .filter((p) => p.is_visible !== false && p.service_slug === slug)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

    if (!matchingPlans.length) {
      pkgSelect.innerHTML = `<option value="Custom Requirement">Custom Requirement</option>`;
      return;
    }

    pkgSelect.innerHTML = matchingPlans
      .map((p) => `<option value="${escapeHtml(p.name)} (${escapeHtml(p.price)})">${escapeHtml(p.name)} — ${escapeHtml(p.price)}</option>`)
      .join("");
  }

  async function loadLiveData() {
    if (!sb) {
      renderAll();
      return;
    }

    try {
      const [settingsRes, servicesRes, plansRes, demosRes, faqsRes] = await Promise.all([
        sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
        sb.from("services").select("*").eq("is_visible", true).order("sort_order"),
        sb.from("plans").select("*").eq("is_visible", true).order("sort_order"),
        sb.from("demos").select("*").eq("is_visible", true).order("sort_order"),
        sb.from("faqs").select("*").eq("is_visible", true).order("sort_order")
      ]);

      if (settingsRes.data) state.settings = { ...state.settings, ...settingsRes.data };
      if (servicesRes.data && servicesRes.data.length) state.services = servicesRes.data;
      if (plansRes.data && plansRes.data.length) state.plans = plansRes.data;
      if (demosRes.data && demosRes.data.length) state.demos = demosRes.data;
      if (faqsRes.data && faqsRes.data.length) state.faqs = faqsRes.data;
    } catch (err) {
      console.warn("Using default content fallback:", err.message);
    }

    renderAll();
  }

  // Mobile menu toggle
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");
  const closeMenu = () => { navLinks.classList.remove("open"); menuToggle.setAttribute("aria-expanded", "false"); };
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  navLinks.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));
  document.addEventListener("click", (e) => {
    if (navLinks.classList.contains("open") && !navLinks.contains(e.target)) closeMenu();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

  document.getElementById("orderService").addEventListener("change", updatePackageOptions);

  // Order Form Submit (Spam Protected + DB Save + Email to Owner)
  document.getElementById("orderForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const statusEl = document.getElementById("orderStatus");
    const submitBtn = document.getElementById("orderSubmitBtn");
    statusEl.className = "form-status";
    statusEl.textContent = "";

    if (isPreviewMode) {
      statusEl.className = "form-status error";
      statusEl.textContent = "Order submission is disabled in preview mode.";
      return;
    }

    const hp = document.getElementById("websiteUrl").value.trim();
    const name = document.getElementById("customerName").value.trim();
    const mobile = document.getElementById("customerMobile").value.replace(/\D/g, "");
    const service = document.getElementById("orderService").value;
    const pkg = document.getElementById("orderPackage").value;
    const msg = document.getElementById("orderMessage").value.trim();
    const customerEmail = document.getElementById("customerEmail").value.trim();

    // Anti-spam check 1: Honeypot & fast bot submission (< 2 seconds)
    if (hp !== "" || Date.now() - formLoadedAt < 2000) {
      statusEl.className = "form-status error";
      statusEl.textContent = "Please wait a moment and try again.";
      return;
    }

    // Anti-spam check 2: Client-side cooldown (45 seconds)
    const lastSubmit = Number(localStorage.getItem("gds_last_order_ts") || "0");
    if (Date.now() - lastSubmit < 45000) {
      statusEl.className = "form-status error";
      statusEl.textContent = "You already submitted a request just now. Please wait 45 seconds or email us directly.";
      return;
    }

    if (name.length < 2) {
      statusEl.className = "form-status error";
      statusEl.textContent = "Please enter your full name.";
      return;
    }

    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      statusEl.className = "form-status error";
      statusEl.textContent = "Please enter a valid email address.";
      return;
    }

    if (mobile.length < 10 || mobile.length > 13) {
      statusEl.className = "form-status error";
      statusEl.textContent = "Please enter a valid 10-digit mobile number.";
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Saving order...";

    if (sb) {
      try {
        const { data, error } = await sb.rpc("submit_order", {
          p_name: name,
          p_mobile: mobile,
          p_service: service,
          p_package: pkg,
          p_message: msg,
          p_email: customerEmail,
          p_honeypot: hp
        });

        if (error) throw error;
        if (data && data.ok === false) {
          statusEl.className = "form-status error";
          statusEl.textContent = data.error || "Could not submit order. Please email us directly.";
          submitBtn.disabled = false;
          submitBtn.textContent = "Submit Order & Send Email";
          return;
        }
      } catch (err) {
        console.warn("Order DB save issue:", err.message);
      }
    }

    localStorage.setItem("gds_last_order_ts", String(Date.now()));

    const orderSubject = `New Order — ${service} (${pkg})`;
    const orderBody =
      `Hello ${state.settings.brand_name},
` +
      `I want to place an order:

` +
      `Name: ${name}
` +
      `Mobile: ${mobile}
` +
      (customerEmail ? `Email: ${customerEmail}
` : "") +
      `Service: ${service}
` +
      `Package: ${pkg}
` +
      (msg ? `Message: ${msg}` : "");

    statusEl.className = "form-status success";
    statusEl.textContent = "Order saved! Your order details are being emailed...";
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit Order & Send Email";

    window.location.href = mailLink(orderSubject, orderBody);
    document.getElementById("orderForm").reset();
    updatePackageOptions();
  });

  // Live Preview Support for Admin Panel (same-origin postMessage only)
  if (isPreviewMode) {
    document.getElementById("previewRibbon").style.display = "block";
    window.addEventListener("message", (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.data && event.data.type === "GDS_PREVIEW_DATA") {
        state = event.data.payload;
        renderAll();
      }
    });
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: "GDS_PREVIEW_READY" }, window.location.origin);
    }
  } else {
    loadLiveData();
  }
})();
