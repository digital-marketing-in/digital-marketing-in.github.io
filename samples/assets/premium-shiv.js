
    (function () {
      'use strict';

      const DEFAULT_EVENTS = [
        { id: 'ring', title: 'Ring Ceremony', dateText: '19th Feb 2027, Friday', time: '6:00 PM Onwards', offsetDays: -2, startHour: 18 },
        { id: 'haldi', title: 'Haldi & Mehendi', dateText: '20th Feb 2027, Saturday', time: '10:00 AM Onwards', offsetDays: -1, startHour: 10 },
        { id: 'mayra', title: 'Mayra', dateText: '20th Feb 2027, Saturday', time: '3:00 PM Onwards', offsetDays: -1, startHour: 15 },
        { id: 'sangeet', title: 'Sangeet Night', dateText: '20th Feb 2027, Saturday', time: '7:00 PM Onwards', offsetDays: -1, startHour: 19 },
        { id: 'wedding', title: 'Wedding', dateText: '21st Feb 2027, Sunday', time: '11:00 AM Onwards', offsetDays: 0, startHour: 11 },
        { id: 'reception', title: 'Reception', dateText: '21st Feb 2027, Sunday', time: '7:00 PM Onwards', offsetDays: 0, startHour: 19 }
      ];

      const DEFAULT_CONFIG = {
        groomName: 'Harsit',
        brideName: 'Jagruti',
        groomParents: 'Shri Rajeshbhai & Smt. Meenaben',
        brideParents: 'Shri Mahendrabhai & Smt. Kavitaben',
        blessingsFrom: 'Elders & Ancestors of Both Families',
        inviteLine: 'With immense joy and happiness, the families invite you and your family to celebrate the wedding of their beloved',
        coupleStory: "Our hearts are full and our smiles wide, we can hardly believe our dreamy eyed teen selves made it here! We're ready to make memories that last a lifetime, and they'll be incomplete without you by our side. Come celebrate our love, share our joy, eat 'till you can't move and help us make this day a beautiful, laughter-filled blur we'll never forget!",
        countdownMsg: 'Our families are excited that you are able to join us in celebrating what we hope will be one of the happiest days of our lives',
        weddingDateISO: '2027-02-21',
        venueName: 'Taj Skyline, Ahmedabad',
        venueAddress: 'Sankalp Square III, Opp. Saket 3, Sindhu Bhavan Road, Thaltej, Ahmedabad, Gujarat 380058',
        lat: 23.0435651,
        lng: 72.4821745,
        whatsappNumber: '',
        events: DEFAULT_EVENTS.map(e => ({ ...e }))
      };

      let config = { ...DEFAULT_CONFIG };
      let rsvps = [];

      try {
        const savedCfg = localStorage.getItem('shivParvatiWeddingConfig_v3');
        if (savedCfg) config = { ...DEFAULT_CONFIG, ...JSON.parse(savedCfg) };
        const savedRsvps = localStorage.getItem('shivParvatiWeddingRsvps_v3');
        if (savedRsvps) rsvps = JSON.parse(savedRsvps);
      } catch (_) {}

      if (!Array.isArray(config.events) || !config.events.length) { config.events = DEFAULT_EVENTS.map(e => ({ ...e })); }

      const VENUE_TABS = [
        { id: 'wedding', label: 'Wedding', hall: 'Royal Mandap Pavilion', offsetDays: 0, time: '11:00 AM Onwards' },
        { id: 'reception', label: 'Reception', hall: 'Grand Ballroom', offsetDays: 0, time: '7:00 PM Onwards' },
        { id: 'haldi', label: 'Haldi & Mehendi', hall: 'Lotus Courtyard Garden', offsetDays: -1, time: '10:00 AM Onwards' },
        { id: 'sangeet', label: 'Sangeet', hall: 'Kailash Grand Ballroom', offsetDays: -1, time: '7:00 PM Onwards' }
      ];

      let activeVenueId = 'wedding';
      let map = null;
      let marker = null;
      let countdownTimer = null;
      let cinemaTourActive = false;
      let cinemaRaf = null;

      function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

      function showToast(msg) {
        const box = document.getElementById('toastBox');
        if (!box) return;
        box.textContent = msg;
        box.classList.remove('hidden');
        clearTimeout(box._t);
        box._t = setTimeout(() => box.classList.add('hidden'), 3200);
      }

      function parseWeddingDate() {
        const p = (config.weddingDateISO || '2027-02-21').split('-').map(Number);
        if (p.length !== 3 || p.some(isNaN)) return new Date(2027, 1, 21, 11, 0, 0);
        return new Date(p[0], p[1] - 1, p[2], 11, 0, 0);
      }

      function addDays(dateObj, offset) {
        const d = new Date(dateObj.getTime());
        d.setDate(d.getDate() + offset);
        return d;
      }

      function formatLongDate(dateObj) {
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const d = dateObj.getDate();
        const suf = (d % 10 === 1 && d !== 11) ? 'st' : (d % 10 === 2 && d !== 12) ? 'nd' : (d % 10 === 3 && d !== 13) ? 'rd' : 'th';
        return `${d}${suf} ${months[dateObj.getMonth()]} ${dateObj.getFullYear()}, ${days[dateObj.getDay()]}`;
      }

      function formatBannerDate(dateObj) {
        const months = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
        return `${dateObj.getDate()} ${months[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
      }

      function downloadICS(ev) {
        const start = addDays(parseWeddingDate(), ev.offsetDays);
        start.setHours(ev.startHour, 0, 0, 0);
        const end = new Date(start.getTime() + 3 * 3600 * 1000);
        const fmt = (dt) => dt.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        const ics = [
          'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ShivParvatiWedding//EN',
          'BEGIN:VEVENT', `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
          `SUMMARY:${ev.title} — ${config.groomName} weds ${config.brideName}`,
          `LOCATION:${config.venueName}, ${config.venueAddress}`,
          'END:VEVENT', 'END:VCALENDAR'
        ].join('\r\n');
        const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${ev.id}-${config.groomName}-${config.brideName}.ics`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`Saved ${ev.title} to calendar`);
      }

      function renderAllFields() {
        const wDate = parseWeddingDate();
        document.title = `${config.groomName} weds ${config.brideName} — Shiv Parvati Wedding Website`;
        document.querySelectorAll('[data-field="groomName"]').forEach(el => { el.textContent = config.groomName; });
        document.querySelectorAll('[data-field="brideName"]').forEach(el => { el.textContent = config.brideName; });
        document.querySelectorAll('[data-field="groomParents"]').forEach(el => { el.textContent = config.groomParents; });
        document.querySelectorAll('[data-field="brideParents"]').forEach(el => { el.textContent = config.brideParents; });
        document.querySelectorAll('[data-field="blessingsFrom"]').forEach(el => { el.textContent = config.blessingsFrom; });
        document.querySelectorAll('[data-field="inviteLine"]').forEach(el => { el.textContent = config.inviteLine; });
        document.querySelectorAll('[data-field="coupleStory"]').forEach(el => { el.textContent = config.coupleStory; });
        document.querySelectorAll('[data-field="countdownMsg"]').forEach(el => { el.textContent = config.countdownMsg; });
        document.querySelectorAll('[data-field="weddingDateDisplay"]').forEach(el => { el.textContent = formatBannerDate(wDate); });
        renderEventsGrid();
        renderVenueSection();
        updateRsvpCount();
      }

      function renderEventsGrid() {
        const grid = document.getElementById('eventsGrid');
        if (!grid) return;
        const wDate = parseWeddingDate();
        grid.innerHTML = '';

        const evList = config.events || DEFAULT_EVENTS;
        evList.forEach((ev, idx) => {
          const evDate = addDays(wDate, ev.offsetDays || 0);
          const displayDate = ev.dateText && ev.dateText.trim() ? ev.dateText.trim() : formatLongDate(evDate);
          const sideClass = idx % 2 === 0 ? 'from-left' : 'from-right';
          const card = document.createElement('article');
          card.className = `event-dome-card ${sideClass} px-6 pt-12 pb-16 text-center flex flex-col items-center`;
          card.innerHTML = `
            <div class="text-[#c9963b] text-sm mb-2" aria-hidden="true">✦</div>
            <h3 class="font-serif-royal text-3xl sm:text-4xl font-semibold text-[#5b4319]">${ev.title}</h3>
            <div class="my-3 h-px w-16 bg-gradient-to-r from-transparent via-[#c9963b] to-transparent"></div>
            <p class="font-serif-royal text-lg sm:text-xl text-[#4c3a21]">${displayDate}</p>
            <p class="font-serif-royal text-base text-[#5b4a33] mt-0.5">${config.venueName}</p>
            <p class="font-serif-royal text-base font-semibold text-[#8a6121] mt-1">${ev.time}</p>
            <button type="button" data-ics-idx="${idx}" class="relative z-10 mt-4 text-[11px] font-medium tracking-wider uppercase text-[#7c5a22] hover:text-[#2d2c72] underline underline-offset-4 transition">
              + Add to Calendar
            </button>
            <svg class="absolute inset-x-0 bottom-0 w-full h-16 pointer-events-none opacity-60" viewBox="0 0 360 70" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 70 L55 32 L105 52 L178 14 L245 48 L298 26 L360 70 Z" fill="url(#mtnGold)" />
              <path d="M0 70 L85 45 L145 58 L218 28 L290 54 L360 40 L360 70 Z" fill="rgba(201,150,59,0.28)" />
              <defs>
                <linearGradient id="mtnGold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#d8a645" stop-opacity="0.55" />
                  <stop offset="100%" stop-color="#f3d48c" stop-opacity="0.15" />
                </linearGradient>
              </defs>
            </svg>
          `;
          grid.appendChild(card);
        });

        grid.querySelectorAll('[data-ics-idx]').forEach(btn => {
          btn.addEventListener('click', () => {
            const i = Number(btn.getAttribute('data-ics-idx'));
            if ((config.events || DEFAULT_EVENTS)[i]) downloadICS((config.events || DEFAULT_EVENTS)[i]);
          });
        });

        observeEventCards();
      }

      function observeEventCards() {
        const cards = document.querySelectorAll('.event-dome-card');
        if (!('IntersectionObserver' in window)) {
          cards.forEach(c => c.classList.add('in-view'));
          return;
        }
        const obs = new IntersectionObserver((entries) => {
          entries.forEach(en => {
            if (en.isIntersecting) {
              en.target.classList.add('in-view');
              obs.unobserve(en.target);
            }
          });
        }, { threshold: 0.16 });
        cards.forEach(c => obs.observe(c));
      }

      function renderVenueSection() {
        const tabsEl = document.getElementById('venueTabs');
        const active = VENUE_TABS.find(t => t.id === activeVenueId) || VENUE_TABS[0];
        const evDate = addDays(parseWeddingDate(), active.offsetDays);

        document.getElementById('venueTitle').textContent = config.venueName;
        document.getElementById('venueAddress').textContent = config.venueAddress;
        document.getElementById('venueHallNote').textContent = `${active.hall} · ${formatLongDate(evDate)} · ${active.time}`;
        document.getElementById('venueMapsLink').setAttribute(
          'href',
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(config.venueName + ', ' + config.venueAddress)}`
        );

        if (tabsEl) {
          tabsEl.innerHTML = '';
          VENUE_TABS.forEach(tab => {
            const isActive = tab.id === activeVenueId;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = isActive
              ? 'w-full py-2.5 px-4 rounded-xl bg-[#2e3e9e] text-white text-sm font-medium shadow-md transition text-center'
              : 'w-full py-2.5 px-4 rounded-xl bg-white/90 hover:bg-white text-[#2d2c72] text-sm font-medium shadow-sm transition text-center';
            btn.textContent = tab.label;
            btn.addEventListener('click', () => {
              activeVenueId = tab.id;
              renderVenueSection();
              if (map && marker) {
                map.flyTo([config.lat, config.lng], 16, { duration: 0.85 });
                marker.bindPopup(`<strong>${config.venueName}</strong><br/>${tab.label} — ${tab.hall}`).openPopup();
              }
            });
            tabsEl.appendChild(btn);
          });
        }
      }

      function initMap() {
        if (typeof L === 'undefined') return;
        const container = document.getElementById('weddingMap');
        if (!container) return;
        map = L.map('weddingMap', { scrollWheelZoom: false }).setView([config.lat, config.lng], 15);
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
          attribution: 'Tiles &copy; Esri',
          maxZoom: 18
        }).addTo(map);
        marker = L.marker([config.lat, config.lng]).addTo(map);
        marker.bindPopup(`<strong>${config.venueName}</strong><br/>Wedding Venue`).openPopup();
      }

      // =========================================================================
      // MASTER SCROLL-SCRUBBED CINEMATIC MOTION ENGINE (Video 00:00 -> 00:56)
      // =========================================================================
      function initMasterScrollEngine() {
        const introTheater = document.getElementById('introTheater');
        const heroArchCard = document.getElementById('heroArchCard');
        const heroArchWrapper = document.getElementById('heroArchWrapper');
        const heroBells = document.getElementById('heroBellsLayer');
        const heroValley = document.getElementById('heroValleyLayer');
        const starryBack = document.getElementById('starryBackLayer');
        const starryFront = document.getElementById('starryFrontMask');
        const risingTitle = document.getElementById('risingTitleLayer');
        const skyLantern = document.getElementById('skyLantern');
        const scrollHint = document.getElementById('scrollHint');

        const kailashWrap = document.getElementById('kailashWrap');
        const kailashImg = document.getElementById('kailashImg');
        const kedarnathWrap = document.getElementById('kedarnathWrap');
        const kedarnathImg = document.getElementById('kedarnathImg');
        const shivlingWrap = document.getElementById('shivlingWrap');
        const shivlingImg = document.getElementById('shivlingImg');
        const lehengaWrap = document.getElementById('lehengaWrap');
        const lehengaImg = document.getElementById('lehengaImg');
        const closingWrap = document.getElementById('closingWrap');
        const closingImg = document.getElementById('closingImg');

        const timelineWrap = document.getElementById('eventsTimelineWrap');
        const timelineFill = document.getElementById('timelineFillLine');
        const timelineDot = document.getElementById('timelineLotusDot');

        const handsStage = document.getElementById('handsStage');
        const handsLeft = document.getElementById('handsLeftImg');
        const handsRight = document.getElementById('handsRightImg');
        const handsGlow = document.getElementById('handsCenterGlow');
        const galleryGrid = document.getElementById('galleryGrid');

        function sectionProgress(el) {
          if (!el) return 0;
          const r = el.getBoundingClientRect();
          const vh = window.innerHeight || 800;
          return clamp((vh - r.top) / (vh + r.height), 0, 1);
        }

        function updateFrame() {
          const vh = window.innerHeight || 800;

          // 1. OPENING FLY-THROUGH THEATER (00:00 -> 00:08)
          if (introTheater) {
            const r = introTheater.getBoundingClientRect();
            const span = Math.max(1, introTheater.offsetHeight - vh);
            const p = clamp(-r.top / span, 0, 1);

            // Scroll hint fades quickly
            if (scrollHint) scrollHint.style.opacity = String(clamp(1 - p * 8, 0, 1));

            // Phase A (0.00 -> 0.30): Arch zooms past camera & dissolves; bells lift up
            const pArch = clamp(p / 0.28, 0, 1);
            if (heroArchCard) {
              heroArchCard.style.opacity = String(1 - pArch);
              heroArchCard.style.transform = `scale(${1 + pArch * 0.65}) translateY(${-pArch * 45}px)`;
            }
            if (heroArchWrapper) {
              heroArchWrapper.style.pointerEvents = pArch > 0.65 ? 'none' : 'auto';
            }
            if (heroBells) {
              heroBells.style.opacity = String(clamp(1 - pArch * 1.2, 0, 1));
              heroBells.style.transform = `translateX(-50%) translateY(${-pArch * 90}px)`;
            }

            // Phase B (0.00 -> 0.48): Himalayan valley zooms in & pans down as we fly into sky
            const pValley = clamp((p - 0.12) / 0.34, 0, 1);
            if (heroValley) {
              heroValley.style.opacity = String(1 - pValley);
              heroValley.style.transform = `scale(${1.02 + p * 0.38}) translateY(${p * 12}%)`;
            }

            // Phase C (0.20 -> 1.00): Starry sky & snowy mountain peak reveal
            const pStarryIn = clamp((p - 0.16) / 0.28, 0, 1);
            const starryScale = 1.18 - clamp((p - 0.25) / 0.75, 0, 1) * 0.16;
            const starryY = (1 - clamp((p - 0.25) / 0.65, 0, 1)) * 4;
            if (starryBack) {
              starryBack.style.opacity = '1';
              starryBack.style.transform = `scale(${starryScale}) translateY(${starryY}%)`;
            }
            if (starryFront) {
              starryFront.style.opacity = String(pStarryIn);
              starryFront.style.transform = `scale(${starryScale}) translateY(${starryY}%)`;
            }

            // Floating red lantern drifts diagonally up during sky fly-through (Video 00:02-00:04)
            if (skyLantern) {
              const pLantern = clamp((p - 0.18) / 0.45, 0, 1);
              const lOp = pLantern > 0 && pLantern < 1 ? Math.sin(pLantern * Math.PI) : 0;
              skyLantern.style.opacity = String(lOp);
              skyLantern.style.transform = `translate(${-pLantern * 65}px, ${-pLantern * 240}px) scale(${0.85 + pLantern * 0.25})`;
            }

            // Phase D (0.50 -> 0.98): Giant White Title rises from BEHIND real snow mountain peaks!
            const pTitle = clamp((p - 0.48) / 0.45, 0, 1);
            const easedTitle = 1 - Math.pow(1 - pTitle, 3);
            if (risingTitle) {
              risingTitle.style.opacity = String(clamp(pTitle * 2.1, 0, 1));
              // Starts low behind the snow ridge (+36vh), rises cleanly into the starry sky (-6vh)
              const ty = 36 - easedTitle * 42;
              risingTitle.style.transform = `translateY(${ty}vh) scale(${0.88 + easedTitle * 0.14})`;
            }
          }

          // 2. CONTINUOUS PARALLAX ZOOM ON FULL-BLEED DEVOTIONAL PAINTINGS
          if (kailashWrap && kailashImg) {
            const pk = sectionProgress(kailashWrap);
            kailashImg.style.transform = `scale(${1.0 + pk * 0.1}) translateY(${(pk - 0.5) * -28}px)`;
          }
          if (kedarnathWrap && kedarnathImg) {
            const pk = sectionProgress(kedarnathWrap);
            kedarnathImg.style.transform = `scale(${1.02 + pk * 0.08}) translateY(${(pk - 0.5) * -24}px)`;
          }
          if (shivlingWrap && shivlingImg) {
            const pk = sectionProgress(shivlingWrap);
            shivlingImg.style.transform = `scale(${1.0 + pk * 0.1}) translateY(${(pk - 0.5) * -26}px)`;
          }
          if (lehengaWrap && lehengaImg) {
            const pk = sectionProgress(lehengaWrap);
            // Sweeping diagonal drape reveal (Video 00:43-00:48)
            lehengaImg.style.transform = `scale(${1.14 - pk * 0.12}) translate(${(0.5 - pk) * 26}px, ${(pk - 0.5) * -22}px)`;
          }
          if (closingWrap && closingImg) {
            const pk = sectionProgress(closingWrap);
            closingImg.style.transform = `scale(${1.0 + pk * 0.09})`;
          }

          // 3. CENTRAL GOLDEN THREAD SCROLL-DRAW IN EVENTS TIMELINE (Video 00:19-00:24)
          if (timelineWrap && timelineFill && timelineDot) {
            const r = timelineWrap.getBoundingClientRect();
            const tp = clamp((vh * 0.65 - r.top) / Math.max(1, r.height), 0, 1);
            timelineFill.style.height = `${(tp * 100).toFixed(1)}%`;
            timelineDot.style.top = `${(tp * 100).toFixed(1)}%`;
          }

          // 4. SPLIT-HALF DIVINE HANDS REACHING TOGETHER ON SCROLL (Video 00:35-00:36)
          if (handsStage && handsLeft && handsRight && handsGlow) {
            const hp = clamp((sectionProgress(handsStage) - 0.1) / 0.45, 0, 1);
            const eased = 1 - Math.pow(1 - hp, 3);
            const offset = (1 - eased) * 14; // slides inward from 14% apart -> 0% touching!
            handsLeft.style.transform = `translateX(${-offset}%)`;
            handsRight.style.transform = `translateX(${offset}%)`;
            handsGlow.style.opacity = String(eased * 0.85);
            handsGlow.style.transform = `translate(-50%, -50%) scale(${0.5 + eased * 0.7})`;
          }

          // 5. CURVED POLAROID FAN OUTWARD ANIMATION ON SCROLL (Video 00:36-00:38)
          if (galleryGrid) {
            const gp = clamp((sectionProgress(galleryGrid) - 0.08) / 0.42, 0, 1);
            const eased = 1 - Math.pow(1 - gp, 3);
            galleryGrid.querySelectorAll('.polaroid-fan').forEach(fig => {
              const targetAngle = Number(fig.getAttribute('data-fan-angle') || 0);
              const targetY = Number(fig.getAttribute('data-fan-y') || 0);
              const curAngle = targetAngle * eased;
              const curY = (1 - eased) * 45 + targetY * eased;
              fig.style.opacity = String(0.25 + eased * 0.75);
              fig.style.transform = `translateY(${curY}px) rotate(${curAngle}deg) scale(${0.86 + eased * 0.14})`;
            });
          }
        }

        // Silky-smooth 60fps interpolated scroll motion loop (butter-smooth on mobile & desktop!)
        let smoothY = window.scrollY || 0;
        let lastAppliedY = -1;
        function smoothLoop() {
          const targetY = window.scrollY || 0;
          smoothY += (targetY - smoothY) * 0.14;
          if (Math.abs(smoothY - targetY) < 0.3) smoothY = targetY;
          if (Math.abs(smoothY - lastAppliedY) > 0.15) {
            lastAppliedY = smoothY;
            updateFrame();
          }
          requestAnimationFrame(smoothLoop);
        }
        window.addEventListener('resize', updateFrame, { passive: true });
        updateFrame();
        requestAnimationFrame(smoothLoop);
      }

      // =========================================================================
      // STARRY SKY SHOOTING STARS & TWINKLES CANVAS (Video 00:03-00:06)
      // =========================================================================
      function initStarryFxCanvas() {
        const canvas = document.getElementById('starryFxCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let w = 0, h = 0;

        function resize() {
          w = canvas.width = window.innerWidth;
          h = canvas.height = window.innerHeight;
        }
        resize();
        window.addEventListener('resize', resize);

        const stars = Array.from({ length: 42 }, () => ({
          x: Math.random() * w,
          y: Math.random() * h * 0.65,
          r: 0.8 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2,
          speed: 0.02 + Math.random() * 0.04
        }));

        let shooter = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 };

        function loop() {
          ctx.clearRect(0, 0, w, h);

          // Twinkling stars
          for (const s of stars) {
            s.phase += s.speed;
            const a = 0.25 + (Math.sin(s.phase) * 0.5 + 0.5) * 0.75;
            ctx.fillStyle = `rgba(255, 246, 210, ${a.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
          }

          // Occasional shooting star across twilight sky
          if (!shooter.active && Math.random() < 0.012) {
            shooter = {
              active: true,
              x: w * (0.2 + Math.random() * 0.6),
              y: h * (0.06 + Math.random() * 0.25),
              vx: 7 + Math.random() * 5,
              vy: 2.5 + Math.random() * 2.5,
              life: 1
            };
          }
          if (shooter.active) {
            const grad = ctx.createLinearGradient(shooter.x, shooter.y, shooter.x - shooter.vx * 10, shooter.y - shooter.vy * 10);
            grad.addColorStop(0, `rgba(255, 248, 220, ${shooter.life})`);
            grad.addColorStop(1, 'rgba(255, 248, 220, 0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(shooter.x, shooter.y);
            ctx.lineTo(shooter.x - shooter.vx * 10, shooter.y - shooter.vy * 10);
            ctx.stroke();
            shooter.x += shooter.vx;
            shooter.y += shooter.vy;
            shooter.life -= 0.032;
            if (shooter.life <= 0) shooter.active = false;
          }

          requestAnimationFrame(loop);
        }
        requestAnimationFrame(loop);
      }

      // =========================================================================
      // CINEMA AUTO-TOUR ENGINE (Plays Intro Fly-Through + Smooth Auto-Scroll)
      // =========================================================================
      const tourBtn = document.getElementById('cinemaTourBtn');
      const tourDot = document.getElementById('tourDot');
      const tourLabel = document.getElementById('tourLabel');

      function stopCinemaTour() {
        cinemaTourActive = false;
        if (cinemaRaf) { cancelAnimationFrame(cinemaRaf); cinemaRaf = null; }
        tourDot.className = 'w-2 h-2 rounded-full bg-amber-300/60';
        tourLabel.textContent = 'Cinema Tour';
      }

      function startCinemaTour() {
        if (cinemaTourActive) return;
        cinemaTourActive = true;
        tourDot.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
        tourLabel.textContent = 'Pause Tour';

        let lastTs = performance.now();
        function step(now) {
          if (!cinemaTourActive) return;
          const dt = Math.min(50, now - lastTs);
          lastTs = now;
          // Smooth cinematic speed: slightly faster through intro fly-through, graceful through scenes
          const introH = (document.getElementById('introTheater') || { offsetHeight: 2200 }).offsetHeight;
          const speedPxPerSec = window.scrollY < introH - window.innerHeight ? 270 : 125;
          const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
          if (window.scrollY >= maxScroll - 2) {
            stopCinemaTour();
            return;
          }
          window.scrollBy(0, (speedPxPerSec * dt) / 1000);
          cinemaRaf = requestAnimationFrame(step);
        }
        cinemaRaf = requestAnimationFrame(step);
      }

      tourBtn.addEventListener('click', () => {
        if (cinemaTourActive) {
          stopCinemaTour();
        } else {
          if (!isPlaying) playSong();
          startCinemaTour();
        }
      });

      // Stop auto-tour cleanly if user manually scrolls with wheel or touch
      window.addEventListener('wheel', () => { if (cinemaTourActive) stopCinemaTour(); }, { passive: true });
      window.addEventListener('touchstart', () => { if (cinemaTourActive) stopCinemaTour(); }, { passive: true });

      // =========================================================================
      // AUDIO CONTROLLER
      // =========================================================================
      const audioEl = document.getElementById('weddingSong');
      const musicToggleBtn = document.getElementById('musicToggleBtn');
      const eqBars = document.getElementById('eqBars');
      const musicStatusLabel = document.getElementById('musicStatusLabel');
      let isPlaying = false;

      function setMusicUI(playing) {
        isPlaying = playing;
        if (playing) {
          eqBars.classList.add('is-playing');
          musicStatusLabel.textContent = 'Song On';
        } else {
          eqBars.classList.remove('is-playing');
          musicStatusLabel.textContent = 'Play Song';
        }
      }

      function playSong() {
        if (!audioEl) return;
        audioEl.volume = 0.85;
        const p = audioEl.play();
        if (p && typeof p.then === 'function') {
          p.then(() => setMusicUI(true)).catch(() => {
            setMusicUI(false);
            showToast('Tap Play Song in the bottom-right corner');
          });
        } else {
          setMusicUI(true);
        }
      }

      musicToggleBtn.addEventListener('click', () => {
        if (isPlaying) { audioEl.pause(); setMusicUI(false); }
        else { playSong(); }
      });

      // "Play Experience ▶" starts exact song + launches the full cinematic fly-through!
      document.getElementById('openInvitationBtn').addEventListener('click', () => {
        playSong();
        if (typeof confetti === 'function') {
          confetti({ particleCount: 50, spread: 60, origin: { y: 0.65 }, colors: ['#ebd089', '#f7df9c', '#f4a9c4', '#a78bfa'] });
        }
        startCinemaTour();
      });

      // =========================================================================
      // RSVP, GALLERY, COUNTDOWN, CUSTOMIZE & AMBIENT PETALS
      // =========================================================================
      function updateRsvpCount() {
        const el = document.getElementById('rsvpCountDisplay');
        if (el) el.textContent = String(rsvps.length);
      }

      document.getElementById('rsvpForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('rsvpName').value.trim();
        if (!name) return;
        const guests = document.getElementById('rsvpGuests').value;
        const statusEl = document.querySelector('input[name="rsvpStatus"]:checked');
        const status = statusEl ? statusEl.value : 'attending';

        rsvps.push({ name, guests, status, ts: Date.now() });
        try { localStorage.setItem('shivParvatiWeddingRsvps_v3', JSON.stringify(rsvps)); } catch (_) {}

        updateRsvpCount();
        const box = document.getElementById('rsvpSuccessBox');
        const txt = document.getElementById('rsvpSuccessText');
        txt.textContent = status === 'attending'
          ? `We look forward to welcoming ${name} (${guests} guest${guests === '1' ? '' : 's'})!`
          : `Thank you, ${name}, for your warm blessings!`;
        box.classList.remove('hidden');
        if (typeof confetti === 'function') {
          confetti({ particleCount: 80, spread: 70, origin: { y: 0.7 }, colors: ['#ebd089', '#52b36a', '#c084fc'] });
        }
        showToast('Attendance confirmed!');
      });

      document.getElementById('whatsappRsvpBtn').addEventListener('click', () => {
        const name = (document.getElementById('rsvpName').value || 'A Well-Wisher').trim();
        const guests = document.getElementById('rsvpGuests').value;
        const statusEl = document.querySelector('input[name="rsvpStatus"]:checked');
        const status = statusEl && statusEl.value === 'blessings' ? 'Sending Warm Blessings' : `Joyfully Attending (${guests} guest${guests === '1' ? '' : 's'})`;
        const note = (document.getElementById('rsvpNote').value || '').trim();
        const msg = encodeURIComponent(`Har Har Mahadev! 🙏\nRSVP for ${config.groomName} weds ${config.brideName}\nName: ${name}\nStatus: ${status}${note ? '\nMessage: ' + note : ''}`);
        const num = (config.whatsappNumber || '').replace(/\D/g, '');
        window.open(num ? `https://wa.me/${num}?text=${msg}` : `https://wa.me/?text=${msg}`, '_blank', 'noopener,noreferrer');
      });

      const lightboxModal = document.getElementById('lightboxModal');
      const lightboxImg = document.getElementById('lightboxImg');
      function bindGallery() {
        document.querySelectorAll('#galleryGrid figure').forEach(fig => {
          if (fig._b) return;
          fig._b = true;
          fig.addEventListener('click', () => {
            const img = fig.querySelector('img');
            if (!img) return;
            lightboxImg.src = img.src;
            lightboxModal.classList.remove('hidden');
          });
        });
      }
      bindGallery();
      document.getElementById('closeLightboxBtn').addEventListener('click', () => lightboxModal.classList.add('hidden'));
      lightboxModal.addEventListener('click', (e) => { if (e.target === lightboxModal) lightboxModal.classList.add('hidden'); });

      document.getElementById('customPhotoInput').addEventListener('change', (e) => {
        const files = Array.from(e.target.files || []).slice(0, 5);
        const grid = document.getElementById('galleryGrid');
        if (!files.length || !grid) return;
        const angles = [-13, -6, 0, 6, 13];
        const ys = [24, 6, -8, 6, 24];
        grid.innerHTML = '';
        files.forEach((f, idx) => {
          const reader = new FileReader();
          reader.onload = (ev) => {
            const fig = document.createElement('figure');
            fig.className = 'polaroid-fan w-28 sm:w-40 cursor-pointer';
            fig.setAttribute('data-fan-angle', String(angles[idx % angles.length]));
            fig.setAttribute('data-fan-y', String(ys[idx % ys.length]));
            fig.innerHTML = `<img src="${ev.target.result}" alt="Couple photo" class="w-full h-24 sm:h-32 object-cover rounded-sm" />`;
            grid.appendChild(fig);
            bindGallery();
          };
          reader.readAsDataURL(f);
        });
        showToast('Couple photos updated in gallery!');
      });

      function startCountdown() {
        if (countdownTimer) clearInterval(countdownTimer);
        function tick() {
          const diff = Math.max(0, parseWeddingDate().getTime() - Date.now());
          const days = Math.floor(diff / 86400000);
          const hours = Math.floor((diff / 3600000) % 24);
          const mins = Math.floor((diff / 60000) % 60);
          const secs = Math.floor((diff / 1000) % 60);
          document.getElementById('heroDaysNum').textContent = String(days);
          document.getElementById('cdDays').textContent = String(days).padStart(2, '0');
          document.getElementById('cdHours').textContent = String(hours).padStart(2, '0');
          document.getElementById('cdMinutes').textContent = String(mins).padStart(2, '0');
          document.getElementById('cdSeconds').textContent = String(secs).padStart(2, '0');
        }
        tick();
        countdownTimer = setInterval(tick, 1000);
      }

      const customizeModal = document.getElementById('customizeModal');
      const SCENE_TARGETS = [
        { id: 'heroValleyLayer', label: 'Hero Opening Scene' },
        { id: 'kailashImg', label: 'Shiv-Parvati Kailash' },
        { id: 'kedarnathImg', label: 'Kedarnath Temple' },
        { id: 'closingImg', label: 'Closing Scene' }
      ];

      function switchEditorTab(tabName) {
        document.querySelectorAll('.ed-tab').forEach(btn => {
          const active = btn.getAttribute('data-ed-tab') === tabName;
          btn.className = active
            ? 'ed-tab py-2 rounded-xl bg-[#2e3e9e] text-white transition'
            : 'ed-tab py-2 rounded-xl bg-indigo-50 text-[#2d2c72] hover:bg-indigo-100 transition';
        });
        document.querySelectorAll('[data-ed-panel]').forEach(panel => {
          panel.classList.toggle('hidden', panel.getAttribute('data-ed-panel') !== tabName);
        });
      }

      document.querySelectorAll('.ed-tab').forEach(btn => {
        btn.addEventListener('click', () => switchEditorTab(btn.getAttribute('data-ed-tab')));
      });

      function populateEditorLists() {
        // Populate Events Editor
        const evBox = document.getElementById('eventsEditorList');
        evBox.innerHTML = '';
        (config.events || DEFAULT_EVENTS).forEach((ev, idx) => {
          const row = document.createElement('div');
          row.className = 'p-3 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-2';
          row.innerHTML = `
            <div class="grid grid-cols-2 gap-2">
              <input data-ev-field="title" data-ev-idx="${idx}" type="text" value="${ev.title.replace(/"/g, '&quot;')}" placeholder="Event Title" class="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#2d2c72]" />
              <input data-ev-field="time" data-ev-idx="${idx}" type="text" value="${ev.time.replace(/"/g, '&quot;')}" placeholder="Time" class="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs text-[#2d2c72]" />
            </div>
            <input data-ev-field="dateText" data-ev-idx="${idx}" type="text" value="${(ev.dateText || '').replace(/"/g, '&quot;')}" placeholder="e.g., 21st Feb 2027, Sunday" class="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs text-[#2d2c72]" />
          `;
          evBox.appendChild(row);
        });

        // Populate 5 Gallery Photo Editors
        const galBox = document.getElementById('galleryPhotoEditors');
        galBox.innerHTML = '';
        const galleryImgs = document.querySelectorAll('#galleryGrid figure img');
        galleryImgs.forEach((imgEl, idx) => {
          const card = document.createElement('div');
          card.className = 'rounded-xl border border-amber-200 bg-white p-2 text-center';
          card.innerHTML = `
            <img src="${imgEl.src}" alt="Slot ${idx + 1}" class="w-full h-20 object-cover rounded-lg mb-1.5" />
            <label class="inline-block w-full py-1 px-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-[#2e3e9e] text-[11px] font-semibold cursor-pointer transition">
              Change Photo ${idx + 1}
              <input type="file" accept="image/*" class="hidden" data-gal-slot="${idx}" />
            </label>
          `;
          galBox.appendChild(card);
        });

        galBox.querySelectorAll('input[data-gal-slot]').forEach(inp => {
          inp.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const slotIdx = Number(inp.getAttribute('data-gal-slot'));
            const reader = new FileReader();
            reader.onload = (ev) => {
              const targetImg = document.querySelectorAll('#galleryGrid figure img')[slotIdx];
              if (targetImg) targetImg.src = ev.target.result;
              const thumb = inp.closest('div').querySelector('img');
              if (thumb) thumb.src = ev.target.result;
              showToast(`Gallery Photo ${slotIdx + 1} updated!`);
            };
            reader.readAsDataURL(file);
          });
        });

        // Populate Background Scene Photo Editors
        const sceneBox = document.getElementById('scenePhotoEditors');
        sceneBox.innerHTML = '';
        SCENE_TARGETS.forEach((sc) => {
          const el = document.getElementById(sc.id);
          if (!el) return;
          const card = document.createElement('div');
          card.className = 'rounded-xl border border-amber-200 bg-white p-2 text-center';
          card.innerHTML = `
            <img src="${el.src}" alt="${sc.label}" class="w-full h-16 object-cover rounded-lg mb-1.5" />
            <div class="text-[11px] font-semibold text-[#2d2c72] mb-1">${sc.label}</div>
            <label class="inline-block w-full py-1 px-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-[#7c5a22] text-[11px] font-semibold cursor-pointer transition">
              Replace Image
              <input type="file" accept="image/*" class="hidden" data-scene-id="${sc.id}" />
            </label>
          `;
          sceneBox.appendChild(card);
        });

        sceneBox.querySelectorAll('input[data-scene-id]').forEach(inp => {
          inp.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const targetId = inp.getAttribute('data-scene-id');
            const reader = new FileReader();
            reader.onload = (ev) => {
              const targetEl = document.getElementById(targetId);
              if (targetEl) targetEl.src = ev.target.result;
              const thumb = inp.closest('div').querySelector('img');
              if (thumb) thumb.src = ev.target.result;
              showToast('Scene photo updated!');
            };
            reader.readAsDataURL(file);
          });
        });
      }

      function openEditorModal() {
        stopCinemaTour();
        document.getElementById('editGroom').value = config.groomName;
        document.getElementById('editBride').value = config.brideName;
        document.getElementById('editGroomParents').value = config.groomParents;
        document.getElementById('editBrideParents').value = config.brideParents;
        document.getElementById('editBlessings').value = config.blessingsFrom;
        document.getElementById('editInviteLine').value = config.inviteLine;
        document.getElementById('editStory').value = config.coupleStory;
        document.getElementById('editCountdownMsg').value = config.countdownMsg;
        document.getElementById('editDate').value = config.weddingDateISO;
        document.getElementById('editWhatsapp').value = config.whatsappNumber || '';
        document.getElementById('editVenueName').value = config.venueName;
        document.getElementById('editVenueAddress').value = config.venueAddress;
        document.getElementById('editLat').value = config.lat;
        document.getElementById('editLng').value = config.lng;
        populateEditorLists();
        switchEditorTab('couple');
        customizeModal.classList.remove('hidden');
      }

      document.getElementById('openCustomizeBtn').addEventListener('click', openEditorModal);
      document.getElementById('topEditBtn').addEventListener('click', openEditorModal);
      document.getElementById('closeCustomizeBtn').addEventListener('click', () => customizeModal.classList.add('hidden'));
      customizeModal.addEventListener('click', (e) => { if (e.target === customizeModal) customizeModal.classList.add('hidden'); });

      function applyEditorChanges() {
        config.groomName = document.getElementById('editGroom').value.trim() || DEFAULT_CONFIG.groomName;
        config.brideName = document.getElementById('editBride').value.trim() || DEFAULT_CONFIG.brideName;
        config.groomParents = document.getElementById('editGroomParents').value.trim() || DEFAULT_CONFIG.groomParents;
        config.brideParents = document.getElementById('editBrideParents').value.trim() || DEFAULT_CONFIG.brideParents;
        config.blessingsFrom = document.getElementById('editBlessings').value.trim() || DEFAULT_CONFIG.blessingsFrom;
        config.inviteLine = document.getElementById('editInviteLine').value.trim() || DEFAULT_CONFIG.inviteLine;
        config.coupleStory = document.getElementById('editStory').value.trim() || DEFAULT_CONFIG.coupleStory;
        config.countdownMsg = document.getElementById('editCountdownMsg').value.trim() || DEFAULT_CONFIG.countdownMsg;
        config.weddingDateISO = document.getElementById('editDate').value || DEFAULT_CONFIG.weddingDateISO;
        config.whatsappNumber = document.getElementById('editWhatsapp').value.trim();
        config.venueName = document.getElementById('editVenueName').value.trim() || DEFAULT_CONFIG.venueName;
        config.venueAddress = document.getElementById('editVenueAddress').value.trim() || DEFAULT_CONFIG.venueAddress;
        const newLat = parseFloat(document.getElementById('editLat').value);
        const newLng = parseFloat(document.getElementById('editLng').value);
        if (!isNaN(newLat) && !isNaN(newLng)) {
          config.lat = newLat;
          config.lng = newLng;
          if (map && marker) {
            map.setView([config.lat, config.lng], 15);
            marker.setLatLng([config.lat, config.lng]);
            marker.bindPopup(`<strong>${config.venueName}</strong><br/>Wedding Venue`);
          }
        }

        // Read all 6 edited events
        const updatedEvents = (config.events || DEFAULT_EVENTS).map(e => ({ ...e }));
        document.querySelectorAll('#eventsEditorList input[data-ev-field]').forEach(inp => {
          const idx = Number(inp.getAttribute('data-ev-idx'));
          const field = inp.getAttribute('data-ev-field');
          if (updatedEvents[idx]) updatedEvents[idx][field] = inp.value.trim();
        });
        config.events = updatedEvents;

        try { localStorage.setItem('shivParvatiWeddingConfig_v3', JSON.stringify(config)); } catch (_) {}
        renderAllFields();
        startCountdown();
      }

      document.getElementById('saveEditorBtn').addEventListener('click', () => {
        applyEditorChanges();
        customizeModal.classList.add('hidden');
        showToast('Sab details aur photos update ho gayi!');
      });

      document.getElementById('customizeForm').addEventListener('submit', (e) => {
        e.preventDefault();
        applyEditorChanges();
        customizeModal.classList.add('hidden');
        showToast('Sab details aur photos update ho gayi!');
      });

      // Export a standalone ready-to-share HTML file with all current edits & photos baked in!
      document.getElementById('exportHtmlBtn').addEventListener('click', () => {
        applyEditorChanges();
        customizeModal.classList.add('hidden');
        const docHtml = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
        const blob = new Blob([docHtml], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${config.groomName.toLowerCase()}-weds-${config.brideName.toLowerCase()}-wedding.html`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        showToast('Customized wedding website HTML download ho gaya!');
      });

      document.getElementById('resetCustomizeBtn').addEventListener('click', () => {
        config = { ...DEFAULT_CONFIG, events: DEFAULT_EVENTS.map(e => ({ ...e })) };
        try { localStorage.removeItem('shivParvatiWeddingConfig_v3'); } catch (_) {}
        renderAllFields();
        startCountdown();
        customizeModal.classList.add('hidden');
        showToast('Sab default par reset ho gaya');
      });

      function initAmbient() {
        const canvas = document.getElementById('ambientCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let w = 0, h = 0;
        function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
        resize();
        window.addEventListener('resize', resize);
        const pts = Array.from({ length: 28 }, (_, i) => ({
          x: Math.random() * w, y: Math.random() * h,
          r: i % 3 === 0 ? 3.2 + Math.random() * 2.2 : 1.4 + Math.random() * 1.6,
          vx: (Math.random() - 0.5) * 0.45, vy: 0.25 + Math.random() * 0.52,
          petal: i % 3 === 0, a: Math.random() * 6.28, s: (Math.random() - 0.5) * 0.025, alpha: 0.3 + Math.random() * 0.42
        }));
        function loop() {
          ctx.clearRect(0, 0, w, h);
          for (const p of pts) {
            p.x += p.vx + Math.sin(p.a) * 0.2; p.y += p.vy; p.a += p.s;
            if (p.y > h + 12) { p.y = -12; p.x = Math.random() * w; }
            if (p.x > w + 12) p.x = -12;
            if (p.x < -12) p.x = w + 12;
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.globalAlpha = p.alpha;
            if (p.petal) {
              ctx.fillStyle = '#f8b4cb';
              ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.45, p.r * 0.75, 0, 0, Math.PI * 2); ctx.fill();
            } else {
              ctx.fillStyle = '#f5d47b';
              ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          }
          requestAnimationFrame(loop);
        }
        requestAnimationFrame(loop);
      }

      function initReveal() {
        const els = document.querySelectorAll('.reveal');
        const archBox = document.getElementById('blessingsArchBox');
        if (!('IntersectionObserver' in window)) {
          els.forEach(e => e.classList.add('visible'));
          if (archBox) archBox.classList.add('arch-drawn');
          return;
        }
        const obs = new IntersectionObserver((entries) => {
          entries.forEach(en => {
            if (en.isIntersecting) {
              en.target.classList.add('visible');
              obs.unobserve(en.target);
            }
          });
        }, { threshold: 0.12 });
        els.forEach(e => obs.observe(e));

        if (archBox) {
          const archObs = new IntersectionObserver((entries) => {
            entries.forEach(en => {
              if (en.isIntersecting) {
                archBox.classList.add('arch-drawn');
                archObs.unobserve(archBox);
              }
            });
          }, { threshold: 0.15 });
          archObs.observe(archBox);
        }
      }

      window.addEventListener('load', () => {
        renderAllFields();
        initMap();
        initMasterScrollEngine();
        initStarryFxCanvas();
        startCountdown();
        initAmbient();
        initReveal();
      });
    })();
  