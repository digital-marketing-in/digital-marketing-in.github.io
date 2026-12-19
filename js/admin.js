(function () {
  "use strict";

  const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
  const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

  let sb = null;
  let draft = JSON.parse(JSON.stringify(window.GDS_DEFAULTS));
  let ordersCache = [];
  let pendingMfaFactorId = null;
  let enrollFactorId = null;

  if (window.isSupabaseConfigured() && window.supabase) {
    sb = window.supabase.createClient(
      window.GDS_CONFIG.SUPABASE_URL,
      window.GDS_CONFIG.SUPABASE_ANON_KEY
    );
  } else {
    document.getElementById("configWarn").classList.add("show");
  }

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.style.display = "block";
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => {
      t.style.display = "none";
    }, 3200);
  }

  function showAuthError(msg) {
    const el = document.getElementById("authAlert");
    el.textContent = msg;
    el.classList.add("show");
  }

  function clearAuthError() {
    document.getElementById("authAlert").classList.remove("show");
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ==================== AUTH & BRUTE-FORCE LOCKOUT ====================
  async function verifyOwnerAndEnter() {
    const { data: isOwner, error } = await sb.rpc("verify_is_owner");
    if (error || !isOwner) {
      await sb.auth.signOut();
      showAuthError("Access Denied: Ye account registered owner nahi hai.");
      return false;
    }

    // Check if MFA (2FA) is enrolled and needs verification for this session
    const { data: aalData } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aalData && aalData.nextLevel === "aal2" && aalData.currentLevel !== "aal2") {
      const { data: factors } = await sb.auth.mfa.listFactors();
      const totp = factors && factors.totp && factors.totp.find((f) => f.status === "verified");
      if (totp) {
        pendingMfaFactorId = totp.id;
        document.getElementById("loginForm").style.display = "none";
        document.getElementById("mfaForm").style.display = "block";
        return false;
      }
    }

    document.getElementById("authScreen").style.display = "none";
    document.getElementById("adminShell").style.display = "block";
    await loadAllAdminData();
    await loadMfaStatus();
    return true;
  }

  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAuthError();

    if (!sb) {
      showAuthError("Pehle js/config.js me apna Supabase URL aur Anon Key set karein.");
      return;
    }

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const btn = document.getElementById("loginBtn");

    btn.disabled = true;
    btn.textContent = "Checking...";

    try {
      // 1. Server-side brute-force lockout check
      const { data: lockInfo } = await sb.rpc("check_login_lockout", { p_email: email });
      if (lockInfo && lockInfo.locked) {
        const mins = Math.ceil((lockInfo.remaining_seconds || 60) / 60);
        showAuthError(`Bahut baar galat password dala gaya. Login ${mins} minute ke liye band hai.`);
        btn.disabled = false;
        btn.textContent = "Login Karein";
        return;
      }

      // 2. Attempt Supabase Auth sign-in
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) {
        const { data: failInfo } = await sb.rpc("record_login_failure", { p_email: email });
        if (failInfo && failInfo.locked) {
          showAuthError("5 baar galat password dalne par login 15 minute ke liye band ho gaya hai.");
        } else {
          const left = Math.max(0, 5 - (failInfo ? failInfo.failed_count : 1));
          showAuthError(`Email ya password galat hai. (${left} attempts bache hain)`);
        }
        btn.disabled = false;
        btn.textContent = "Login Karein";
        return;
      }

      // 3. Verify owner role & reset failed attempts
      const ok = await verifyOwnerAndEnter();
      if (ok) {
        await sb.rpc("reset_login_attempts", { p_email: email });
      }
    } catch (err) {
      showAuthError("Login error: " + err.message);
    }

    btn.disabled = false;
    btn.textContent = "Login Karein";
  });

  document.getElementById("mfaForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAuthError();
    const code = document.getElementById("mfaCode").value.trim();
    const btn = document.getElementById("mfaVerifyBtn");
    btn.disabled = true;

    try {
      const { data: challenge, error: chErr } = await sb.auth.mfa.challenge({
        factorId: pendingMfaFactorId
      });
      if (chErr) throw chErr;

      const { error: verErr } = await sb.auth.mfa.verify({
        factorId: pendingMfaFactorId,
        challengeId: challenge.id,
        code
      });
      if (verErr) throw verErr;

      await verifyOwnerAndEnter();
    } catch (err) {
      showAuthError("Galat 6-digit code. Dobara check karke daalein.");
    }
    btn.disabled = false;
  });

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    if (sb) await sb.auth.signOut();
    window.location.reload();
  });

  // ==================== TABS NAVIGATION ====================
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".panel-section").forEach((s) => s.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.getAttribute("data-tab")).classList.add("active");
    });
  });

  // ==================== LOAD ALL DATA FROM SUPABASE ====================
  async function loadAllAdminData() {
    const [settingsRes, servicesRes, plansRes, demosRes, faqsRes] = await Promise.all([
      sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
      sb.from("services").select("*").order("sort_order"),
      sb.from("plans").select("*").order("sort_order"),
      sb.from("demos").select("*").order("sort_order"),
      sb.from("faqs").select("*").order("sort_order")
    ]);

    if (settingsRes.data) draft.settings = { ...draft.settings, ...settingsRes.data };
    if (servicesRes.data) draft.services = servicesRes.data;
    if (plansRes.data) draft.plans = plansRes.data;
    if (demosRes.data) draft.demos = demosRes.data;
    if (faqsRes.data) draft.faqs = faqsRes.data;

    fillFormFields();
    renderServicesEditor();
    renderPlansEditor();
    renderDemosEditor();
    renderFaqEditor();
    await loadOrders();
    await loadBackups();
  }

  function fillFormFields() {
    const s = draft.settings;
    document.getElementById("setBrandName").value = s.brand_name || "";
    document.getElementById("setContactEmail").value = s.contact_email || "gopalsolanki769897@gmail.com";
    document.getElementById("setTagline").value = s.tagline || "";
    document.getElementById("setLogoUrl").value = s.logo_url || "";
    updateImgPreview("logoPreview", s.logo_url);

    document.getElementById("setOfferEnabled").checked = Boolean(s.offer_enabled);
    document.getElementById("setOfferText").value = s.offer_text || "";

    document.getElementById("setColorBg").value = s.color_bg || "#050507";
    document.getElementById("setColorNavy").value = s.color_navy || "#11131A";
    document.getElementById("setColorGold").value = s.color_gold || "#D4AF37";
    document.getElementById("setFooterText").value = s.footer_text || "";

    document.getElementById("setHeroTitle").value = s.hero_title || "";
    document.getElementById("setHeroSubtitle").value = s.hero_subtitle || "";
    document.getElementById("setHeroCta").value = s.hero_cta_text || "Order Now";
    document.getElementById("setHeroImageUrl").value = s.hero_image_url || "";
    updateImgPreview("heroImgPreview", s.hero_image_url);

    document.getElementById("setExcelTitle").value = s.excel_title || "Excel Service";
    document.getElementById("setExcelSubtitle").value = s.excel_subtitle || "";
    document.getElementById("setExcelPriceText").value = s.excel_price_text || "";
    document.getElementById("setExcelNote").value = s.excel_note || "";
    document.getElementById("setExcelFeatures").value = (s.excel_features || []).join("\n");
  }

  function updateImgPreview(imgId, url) {
    const el = document.getElementById(imgId);
    if (url) {
      el.src = url;
      el.style.display = "block";
    } else {
      el.style.display = "none";
    }
  }

  function collectSettingsFromUI() {
    draft.settings = {
      id: 1,
      brand_name: document.getElementById("setBrandName").value.trim() || "Digital Marketing",
      contact_email: document.getElementById("setContactEmail").value.trim() || "gopalsolanki769897@gmail.com",
      tagline: document.getElementById("setTagline").value.trim(),
      logo_url: document.getElementById("setLogoUrl").value.trim(),
      offer_enabled: document.getElementById("setOfferEnabled").checked,
      offer_text: document.getElementById("setOfferText").value.trim(),
      color_bg: document.getElementById("setColorBg").value,
      color_navy: document.getElementById("setColorNavy").value,
      color_gold: document.getElementById("setColorGold").value,
      footer_text: document.getElementById("setFooterText").value.trim(),
      hero_title: document.getElementById("setHeroTitle").value.trim(),
      hero_subtitle: document.getElementById("setHeroSubtitle").value.trim(),
      hero_cta_text: document.getElementById("setHeroCta").value.trim() || "Order Now",
      hero_image_url: document.getElementById("setHeroImageUrl").value.trim(),
      excel_title: document.getElementById("setExcelTitle").value.trim(),
      excel_subtitle: document.getElementById("setExcelSubtitle").value.trim(),
      excel_price_text: document.getElementById("setExcelPriceText").value.trim(),
      excel_note: document.getElementById("setExcelNote").value.trim(),
      excel_features: document
        .getElementById("setExcelFeatures")
        .value.split("\n")
        .map((x) => x.trim())
        .filter(Boolean)
    };
  }

  // ==================== SECURE IMAGE UPLOAD (ADMIN ONLY, <= 2MB) ====================
  async function uploadImageFile(file, folder) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error("Sirf JPG, PNG ya WEBP photo hi upload kar sakte hain.");
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error("Photo 2 MB se chhoti honi chahiye.");
    }

    const ext = file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const filePath = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await sb.storage.from("studio-media").upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type
    });
    if (error) throw error;

    const { data } = sb.storage.from("studio-media").getPublicUrl(filePath);
    return data.publicUrl;
  }

  document.getElementById("logoFileInput").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      showToast("Logo upload ho raha hai...");
      const url = await uploadImageFile(file, "logos");
      document.getElementById("setLogoUrl").value = url;
      updateImgPreview("logoPreview", url);
      showToast("Logo upload ho gaya! Ab Save & Publish dabayein.");
    } catch (err) {
      showToast("Upload failed: " + err.message);
    }
  });

  document.getElementById("clearLogoBtn").addEventListener("click", () => {
    document.getElementById("setLogoUrl").value = "";
    updateImgPreview("logoPreview", "");
  });

  document.getElementById("heroFileInput").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      showToast("Hero photo upload ho raha hai...");
      const url = await uploadImageFile(file, "hero");
      document.getElementById("setHeroImageUrl").value = url;
      updateImgPreview("heroImgPreview", url);
      showToast("Hero photo upload ho gaya! Ab Save & Publish dabayein.");
    } catch (err) {
      showToast("Upload failed: " + err.message);
    }
  });

  document.getElementById("clearHeroImgBtn").addEventListener("click", () => {
    document.getElementById("setHeroImageUrl").value = "";
    updateImgPreview("heroImgPreview", "");
  });

  // ==================== SERVICES EDITOR ====================
  function renderServicesEditor() {
    const container = document.getElementById("servicesEditorList");
    container.innerHTML = draft.services
      .map(
        (srv, idx) => `
        <div class="item-box" data-idx="${idx}">
          <div class="item-box-top">
            <span class="item-title-tag">Service #${idx + 1}: ${escapeHtml(srv.title)}</span>
            <div style="display:flex; gap:8px; align-items:center;">
              <label class="checkbox-row" style="font-size:13px;">
                <input type="checkbox" class="srv-visible" ${srv.is_visible !== false ? "checked" : ""} />
                <span>Public me dikhao</span>
              </label>
              <button type="button" class="btn btn-danger btn-sm del-srv-btn">Delete</button>
            </div>
          </div>
          <div class="grid-3">
            <div class="field">
              <label>Service Naam</label>
              <input type="text" class="srv-title" value="${escapeHtml(srv.title)}" />
            </div>
            <div class="field">
              <label>Slug (short ID)</label>
              <input type="text" class="srv-slug" value="${escapeHtml(srv.slug)}" />
            </div>
            <div class="field">
              <label>Starting Price Label</label>
              <input type="text" class="srv-price" value="${escapeHtml(srv.starting_price || "")}" />
            </div>
          </div>
          <div class="field">
            <label>Short Description</label>
            <input type="text" class="srv-desc" value="${escapeHtml(srv.short_desc)}" />
          </div>
        </div>
      `
      )
      .join("");

    container.querySelectorAll(".item-box").forEach((box, idx) => {
      box.querySelector(".srv-title").addEventListener("input", (e) => (draft.services[idx].title = e.target.value));
      box.querySelector(".srv-slug").addEventListener("input", (e) => {
        draft.services[idx].slug = e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, "");
      });
      box.querySelector(".srv-price").addEventListener("input", (e) => (draft.services[idx].starting_price = e.target.value));
      box.querySelector(".srv-desc").addEventListener("input", (e) => (draft.services[idx].short_desc = e.target.value));
      box.querySelector(".srv-visible").addEventListener("change", (e) => (draft.services[idx].is_visible = e.target.checked));
      box.querySelector(".del-srv-btn").addEventListener("click", () => {
        draft.services.splice(idx, 1);
        renderServicesEditor();
      });
    });
  }

  document.getElementById("addServiceBtn").addEventListener("click", () => {
    draft.services.push({
      slug: "service-" + (draft.services.length + 1),
      title: "New Service",
      short_desc: "Service ki short detail yahan likhein.",
      icon: "sparkles",
      starting_price: "Starts at ₹499",
      is_visible: true,
      sort_order: draft.services.length + 1
    });
    renderServicesEditor();
  });

  // ==================== PLANS EDITOR ====================
  function renderPlansEditor() {
    const container = document.getElementById("plansEditorList");
    const slugOptions = draft.services.map((s) => `<option value="${escapeHtml(s.slug)}">${escapeHtml(s.title)} (${escapeHtml(s.slug)})</option>`).join("");

    container.innerHTML = draft.plans
      .map(
        (p, idx) => `
        <div class="item-box">
          <div class="item-box-top">
            <span class="item-title-tag">${escapeHtml(p.service_slug.toUpperCase())} — ${escapeHtml(p.name)} (${escapeHtml(p.price)})</span>
            <div style="display:flex; gap:10px; align-items:center;">
              <label class="checkbox-row" style="font-size:13px;">
                <input type="checkbox" class="plan-pop" ${p.is_popular ? "checked" : ""} />
                <span>Highlight (Popular)</span>
              </label>
              <button type="button" class="btn btn-danger btn-sm del-plan-btn">Delete</button>
            </div>
          </div>
          <div class="grid-3">
            <div class="field">
              <label>Service Category</label>
              <select class="plan-slug">${slugOptions}</select>
            </div>
            <div class="field">
              <label>Plan Naam</label>
              <input type="text" class="plan-name" value="${escapeHtml(p.name)}" />
            </div>
            <div class="field">
              <label>Price</label>
              <input type="text" class="plan-price" value="${escapeHtml(p.price)}" />
            </div>
          </div>
          <div class="field">
            <label>Badge Label (optional, e.g. Most Popular)</label>
            <input type="text" class="plan-badge" value="${escapeHtml(p.badge || "")}" />
          </div>
          <div class="field">
            <label>Features (har line me ek feature)</label>
            <textarea class="plan-feats" rows="4">${escapeHtml((p.features || []).join("\n"))}</textarea>
          </div>
        </div>
      `
      )
      .join("");

    container.querySelectorAll(".item-box").forEach((box, idx) => {
      const slugSel = box.querySelector(".plan-slug");
      slugSel.value = draft.plans[idx].service_slug;
      slugSel.addEventListener("change", (e) => (draft.plans[idx].service_slug = e.target.value));
      box.querySelector(".plan-name").addEventListener("input", (e) => (draft.plans[idx].name = e.target.value));
      box.querySelector(".plan-price").addEventListener("input", (e) => (draft.plans[idx].price = e.target.value));
      box.querySelector(".plan-badge").addEventListener("input", (e) => (draft.plans[idx].badge = e.target.value));
      box.querySelector(".plan-pop").addEventListener("change", (e) => (draft.plans[idx].is_popular = e.target.checked));
      box.querySelector(".plan-feats").addEventListener("input", (e) => {
        draft.plans[idx].features = e.target.value.split("\n").map((x) => x.trim()).filter(Boolean);
      });
      box.querySelector(".del-plan-btn").addEventListener("click", () => {
        draft.plans.splice(idx, 1);
        renderPlansEditor();
      });
    });
  }

  document.getElementById("addPlanBtn").addEventListener("click", () => {
    draft.plans.push({
      service_slug: "wedding",
      name: "New Plan",
      price: "₹500",
      badge: "",
      features: ["Feature 1", "Feature 2"],
      is_popular: false,
      is_visible: true,
      sort_order: draft.plans.length + 1
    });
    renderPlansEditor();
  });

  // ==================== DEMOS EDITOR ====================
  function renderDemosEditor() {
    const container = document.getElementById("demosEditorList");
    container.innerHTML = draft.demos
      .map(
        (d, idx) => `
        <div class="item-box">
          <div class="item-box-top">
            <span class="item-title-tag">Demo #${idx + 1}: ${escapeHtml(d.title)}</span>
            <button type="button" class="btn btn-danger btn-sm del-demo-btn">Delete</button>
          </div>
          <div class="grid-2">
            <div class="field">
              <label>Demo Title</label>
              <input type="text" class="demo-title" value="${escapeHtml(d.title)}" />
            </div>
            <div class="field">
              <label>Category</label>
              <input type="text" class="demo-cat" value="${escapeHtml(d.category)}" />
            </div>
          </div>
          <div class="field">
            <label>Demo Website Link (https://...)</label>
            <input type="url" class="demo-url" value="${escapeHtml(d.demo_url || "")}" placeholder="https://..." />
          </div>
          <div class="field">
            <label>Demo Photo Upload (JPG/PNG/WEBP, max 2MB)</label>
            <input type="file" class="demo-file" accept="image/jpeg,image/png,image/webp" />
            <input type="url" class="demo-img" value="${escapeHtml(d.image_url || "")}" placeholder="Ya photo URL paste karein" style="margin-top:6px;" />
            ${d.image_url ? `<img src="${escapeHtml(d.image_url)}" class="img-preview" alt="Demo" />` : ""}
          </div>
        </div>
      `
      )
      .join("");

    container.querySelectorAll(".item-box").forEach((box, idx) => {
      box.querySelector(".demo-title").addEventListener("input", (e) => (draft.demos[idx].title = e.target.value));
      box.querySelector(".demo-cat").addEventListener("input", (e) => (draft.demos[idx].category = e.target.value));
      box.querySelector(".demo-url").addEventListener("input", (e) => (draft.demos[idx].demo_url = e.target.value));
      box.querySelector(".demo-img").addEventListener("input", (e) => (draft.demos[idx].image_url = e.target.value));
      box.querySelector(".demo-file").addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          showToast("Demo photo upload ho raha hai...");
          const url = await uploadImageFile(file, "demos");
          draft.demos[idx].image_url = url;
          renderDemosEditor();
          showToast("Demo photo upload ho gaya!");
        } catch (err) {
          showToast("Upload error: " + err.message);
        }
      });
      box.querySelector(".del-demo-btn").addEventListener("click", () => {
        draft.demos.splice(idx, 1);
        renderDemosEditor();
      });
    });
  }

  document.getElementById("addDemoBtn").addEventListener("click", () => {
    draft.demos.push({
      title: "New Demo Sample",
      category: "Wedding Invitation",
      image_url: "",
      demo_url: "",
      is_visible: true,
      sort_order: draft.demos.length + 1
    });
    renderDemosEditor();
  });

  // ==================== FAQ EDITOR ====================
  function renderFaqEditor() {
    const container = document.getElementById("faqEditorList");
    container.innerHTML = draft.faqs
      .map(
        (f, idx) => `
        <div class="item-box">
          <div class="item-box-top">
            <span class="item-title-tag">FAQ #${idx + 1}</span>
            <button type="button" class="btn btn-danger btn-sm del-faq-btn">Delete</button>
          </div>
          <div class="field">
            <label>Sawal (Question)</label>
            <input type="text" class="faq-q" value="${escapeHtml(f.question)}" />
          </div>
          <div class="field">
            <label>Jawab (Answer)</label>
            <textarea class="faq-a" rows="2">${escapeHtml(f.answer)}</textarea>
          </div>
        </div>
      `
      )
      .join("");

    container.querySelectorAll(".item-box").forEach((box, idx) => {
      box.querySelector(".faq-q").addEventListener("input", (e) => (draft.faqs[idx].question = e.target.value));
      box.querySelector(".faq-a").addEventListener("input", (e) => (draft.faqs[idx].answer = e.target.value));
      box.querySelector(".del-faq-btn").addEventListener("click", () => {
        draft.faqs.splice(idx, 1);
        renderFaqEditor();
      });
    });
  }

  document.getElementById("addFaqBtn").addEventListener("click", () => {
    draft.faqs.push({
      question: "Naya sawal yahan likhein?",
      answer: "Iska jawab yahan likhein.",
      is_visible: true,
      sort_order: draft.faqs.length + 1
    });
    renderFaqEditor();
  });

  // ==================== LIVE PREVIEW BEFORE PUBLISH ====================
  const previewModal = document.getElementById("previewModal");
  const previewFrame = document.getElementById("previewFrame");

  function openPreview() {
    collectSettingsFromUI();
    previewModal.classList.add("open");
    previewFrame.src = "../index.html?preview=1&t=" + Date.now();
  }

  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.data && event.data.type === "GDS_PREVIEW_READY") {
      previewFrame.contentWindow.postMessage(
        { type: "GDS_PREVIEW_DATA", payload: draft },
        window.location.origin
      );
    }
  });

  document.getElementById("previewBtn").addEventListener("click", openPreview);
  document.getElementById("closePreviewBtn").addEventListener("click", () => {
    previewModal.classList.remove("open");
  });
  document.getElementById("previewMobileBtn").addEventListener("click", () => {
    previewFrame.classList.add("mobile");
  });
  document.getElementById("previewDesktopBtn").addEventListener("click", () => {
    previewFrame.classList.remove("mobile");
  });

  // ==================== PUBLISH ALL CHANGES TO SUPABASE ====================
  async function publishAllChanges() {
    collectSettingsFromUI();
    const btn = document.getElementById("publishAllBtn");
    btn.disabled = true;
    btn.textContent = "Publishing...";

    try {
      // 1. Update site_settings
      const { error: sErr } = await sb.from("site_settings").upsert({
        ...draft.settings,
        id: 1,
        updated_at: new Date().toISOString()
      });
      if (sErr) throw sErr;

      // 2. Replace services, plans, demos, faqs cleanly (owner-verified on server via RLS)
      await sb.from("services").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      if (draft.services.length) {
        const cleanServices = draft.services.map((x, i) => ({
          slug: x.slug || `srv-${i + 1}`,
          title: x.title,
          short_desc: x.short_desc,
          icon: x.icon || "sparkles",
          starting_price: x.starting_price || "",
          is_visible: x.is_visible !== false,
          sort_order: i + 1
        }));
        const { error } = await sb.from("services").insert(cleanServices);
        if (error) throw error;
      }

      await sb.from("plans").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      if (draft.plans.length) {
        const cleanPlans = draft.plans.map((x, i) => ({
          service_slug: x.service_slug,
          name: x.name,
          price: x.price,
          badge: x.badge || "",
          features: x.features || [],
          is_popular: Boolean(x.is_popular),
          is_visible: x.is_visible !== false,
          sort_order: i + 1
        }));
        const { error } = await sb.from("plans").insert(cleanPlans);
        if (error) throw error;
      }

      await sb.from("demos").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      if (draft.demos.length) {
        const cleanDemos = draft.demos.map((x, i) => ({
          title: x.title,
          category: x.category,
          image_url: x.image_url || "",
          demo_url: x.demo_url || "",
          is_visible: x.is_visible !== false,
          sort_order: i + 1
        }));
        const { error } = await sb.from("demos").insert(cleanDemos);
        if (error) throw error;
      }

      await sb.from("faqs").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      if (draft.faqs.length) {
        const cleanFaqs = draft.faqs.map((x, i) => ({
          question: x.question,
          answer: x.answer,
          is_visible: x.is_visible !== false,
          sort_order: i + 1
        }));
        const { error } = await sb.from("faqs").insert(cleanFaqs);
        if (error) throw error;
      }

      previewModal.classList.remove("open");
      showToast("Sab changes live website par publish ho gaye!");
      await loadAllAdminData();
    } catch (err) {
      showToast("Publish Error: " + err.message);
    }

    btn.disabled = false;
    btn.textContent = "Save & Publish Live";
  }

  document.getElementById("publishAllBtn").addEventListener("click", publishAllChanges);
  document.getElementById("previewPublishBtn").addEventListener("click", publishAllChanges);

  // ==================== ORDERS MANAGEMENT ====================
  async function loadOrders() {
    const { data, error } = await sb
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      document.getElementById("ordersList").innerHTML = `<p class="hint">Orders load error: ${escapeHtml(error.message)}</p>`;
      return;
    }

    ordersCache = data || [];
    const newCount = ordersCache.filter((o) => o.status === "Naya").length;
    document.getElementById("newOrdersBadge").textContent = String(newCount);
    renderOrders();
  }

  function renderOrders() {
    const filter = document.getElementById("orderFilter").value;
    const list = filter === "ALL" ? ordersCache : ordersCache.filter((o) => o.status === filter);
    const container = document.getElementById("ordersList");

    if (!list.length) {
      container.innerHTML = `<p class="hint">Abhi koi order nahi hai.</p>`;
      return;
    }

    container.innerHTML = list
      .map((o) => {
        const statusCls = o.status === "Naya" ? "status-Naya" : o.status === "Baat ho gayi" ? "status-Baat" : "status-Kaam";
        const dt = new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
        return `
          <div class="order-card">
            <div class="order-top">
              <div>
                <strong>${escapeHtml(o.customer_name)}</strong>
                <span class="status-pill ${statusCls}" style="margin-left:8px;">${escapeHtml(o.status)}</span>
              </div>
              <span class="hint">${escapeHtml(dt)}</span>
            </div>
            <div class="order-meta">
              <span><strong>Mobile:</strong> ${escapeHtml(o.mobile)}</span>
              ${o.customer_email ? `<span><strong>Email:</strong> ${escapeHtml(o.customer_email)}</span>` : ""}
              <span><strong>Service:</strong> ${escapeHtml(o.service_name)}</span>
              <span><strong>Package:</strong> ${escapeHtml(o.package_name || "-")}</span>
            </div>
            ${o.message ? `<p style="font-size:14px; margin-bottom:12px;"><strong>Message:</strong> ${escapeHtml(o.message)}</p>` : ""}
            <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
              <select class="order-status-select" data-id="${escapeHtml(o.id)}" style="padding:7px 10px; border-radius:8px; border:1.5px solid var(--border); font-weight:600;">
                <option value="Naya" ${o.status === "Naya" ? "selected" : ""}>Naya</option>
                <option value="Baat ho gayi" ${o.status === "Baat ho gayi" ? "selected" : ""}>Baat ho gayi</option>
                <option value="Kaam ho gaya" ${o.status === "Kaam ho gaya" ? "selected" : ""}>Kaam ho gaya</option>
              </select>
              ${o.customer_email ? `<a href="mailto:${escapeHtml(o.customer_email)}?subject=${encodeURIComponent("Aapke " + o.service_name + " order ke baare me — Digital Marketing")}" class="btn btn-gold btn-sm" style="text-decoration:none;">Email Reply</a>` : ""}
              <button type="button" class="btn btn-danger btn-sm del-order-btn" data-id="${escapeHtml(o.id)}">Delete</button>
            </div>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll(".order-status-select").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const id = sel.getAttribute("data-id");
        const status = sel.value;
        const { error } = await sb.from("orders").update({ status }).eq("id", id);
        if (error) showToast("Status update error: " + error.message);
        else {
          showToast(`Order status "${status}" set ho gaya!`);
          await loadOrders();
        }
      });
    });

    container.querySelectorAll(".del-order-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Kya aap ye order delete karna chahte hain?")) return;
        const id = btn.getAttribute("data-id");
        const { error } = await sb.from("orders").delete().eq("id", id);
        if (error) showToast("Delete error: " + error.message);
        else {
          showToast("Order delete ho gaya.");
          await loadOrders();
        }
      });
    });
  }

  document.getElementById("orderFilter").addEventListener("change", renderOrders);
  document.getElementById("refreshOrdersBtn").addEventListener("click", loadOrders);

  // ==================== BACKUP & RESTORE ====================
  async function loadBackups() {
    const { data, error } = await sb
      .from("site_backups")
      .select("id, label, created_at, snapshot")
      .order("created_at", { ascending: false })
      .limit(15);

    const container = document.getElementById("backupsList");
    if (error) {
      container.innerHTML = `<p class="hint">Backup load error: ${escapeHtml(error.message)}</p>`;
      return;
    }

    if (!data || !data.length) {
      container.innerHTML = `<p class="hint">Abhi koi saved backup nahi hai. Upar "Database Backup Save Karein" dabayein.</p>`;
      return;
    }

    container.innerHTML = data
      .map((b) => {
        const dt = new Date(b.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
        return `
          <div class="item-box" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
              <strong>${escapeHtml(b.label)}</strong>
              <div class="hint">${escapeHtml(dt)}</div>
            </div>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-gold btn-sm restore-db-btn" data-id="${escapeHtml(b.id)}">Wapas Laayein (Restore)</button>
              <button type="button" class="btn btn-danger btn-sm del-backup-btn" data-id="${escapeHtml(b.id)}">Delete</button>
            </div>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll(".restore-db-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const b = data.find((x) => x.id === btn.getAttribute("data-id"));
        if (!b || !confirm(`"${b.label}" backup se purana data restore karein aur live publish karein?`)) return;
        draft = JSON.parse(JSON.stringify(b.snapshot));
        fillFormFields();
        renderServicesEditor();
        renderPlansEditor();
        renderDemosEditor();
        renderFaqEditor();
        await publishAllChanges();
      });
    });

    container.querySelectorAll(".del-backup-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const { error: delErr } = await sb.from("site_backups").delete().eq("id", btn.getAttribute("data-id"));
        if (!delErr) {
          showToast("Backup delete ho gaya.");
          await loadBackups();
        }
      });
    });
  }

  document.getElementById("saveDbBackupBtn").addEventListener("click", async () => {
    collectSettingsFromUI();
    const label = "Backup — " + new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
    const { error } = await sb.from("site_backups").insert({ label, snapshot: draft });
    if (error) showToast("Backup save error: " + error.message);
    else {
      showToast("Database me backup save ho gaya!");
      await loadBackups();
    }
  });

  document.getElementById("downloadBackupBtn").addEventListener("click", () => {
    collectSettingsFromUI();
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `digital-marketing-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    showToast("Backup JSON file download ho gayi!");
  });

  document.getElementById("uploadRestoreInput").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed.settings || !Array.isArray(parsed.services)) {
        throw new Error("Ye valid Digital Marketing backup file nahi hai.");
      }
      if (!confirm("Is JSON file se pura website data restore aur live publish karein?")) return;
      draft = parsed;
      fillFormFields();
      renderServicesEditor();
      renderPlansEditor();
      renderDemosEditor();
      renderFaqEditor();
      await publishAllChanges();
    } catch (err) {
      showToast("Restore error: " + err.message);
    }
    e.target.value = "";
  });

  // ==================== 2-STEP VERIFICATION (TOTP 2FA) ====================
  async function loadMfaStatus() {
    const statusBox = document.getElementById("mfaStatusBox");
    const setupArea = document.getElementById("mfaSetupArea");
    const { data: factors } = await sb.auth.mfa.listFactors();
    const verified = factors && factors.totp && factors.totp.find((f) => f.status === "verified");

    if (verified) {
      statusBox.innerHTML = `<span style="color:var(--success);">&#10003; 2-Step Verification (2FA) CHALU hai.</span>`;
      setupArea.innerHTML = `<button type="button" id="disableMfaBtn" class="btn btn-danger btn-sm">2FA Band Karein</button>`;
      document.getElementById("disableMfaBtn").addEventListener("click", async () => {
        if (!confirm("Kya aap sach me 2-Step Verification band karna chahte hain?")) return;
        const { error } = await sb.auth.mfa.unenroll({ factorId: verified.id });
        if (error) showToast("Error: " + error.message);
        else {
          showToast("2FA band ho gaya.");
          await loadMfaStatus();
        }
      });
    } else {
      statusBox.innerHTML = `<span style="color:var(--warning);">2-Step Verification abhi BAND hai. Security badhane ke liye niche click karein.</span>`;
      setupArea.innerHTML = `<button type="button" id="enableMfaBtn" class="btn btn-navy">2-Step Verification Chalu Karein</button>`;
      document.getElementById("enableMfaBtn").addEventListener("click", startMfaEnroll);
    }
  }

  async function startMfaEnroll() {
    const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Owner Phone Authenticator" });
    if (error) {
      showToast("2FA setup error: " + error.message);
      return;
    }
    enrollFactorId = data.id;
    document.getElementById("mfaQrImg").src = data.totp.qr_code;
    document.getElementById("mfaEnrollBox").style.display = "block";
  }

  document.getElementById("confirmMfaEnrollBtn").addEventListener("click", async () => {
    const code = document.getElementById("mfaEnrollCode").value.trim();
    try {
      const { data: ch, error: chErr } = await sb.auth.mfa.challenge({ factorId: enrollFactorId });
      if (chErr) throw chErr;
      const { error: vErr } = await sb.auth.mfa.verify({ factorId: enrollFactorId, challengeId: ch.id, code });
      if (vErr) throw vErr;
      document.getElementById("mfaEnrollBox").style.display = "none";
      showToast("2-Step Verification chalu ho gaya!");
      await loadMfaStatus();
    } catch (err) {
      showToast("Galat code. Dobara try karein.");
    }
  });

  // Auto-check existing session on page load
  (async function init() {
    if (!sb) return;
    const { data } = await sb.auth.getSession();
    if (data && data.session) {
      await verifyOwnerAndEnter();
    }
  })();
})();
