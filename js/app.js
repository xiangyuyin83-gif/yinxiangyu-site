(() => {
  const DATA = {};
  const LS_TREE = "local-replica-tech-tree-v1";
  const LS_NOTES = "local-replica-notes-v1";
  const LS_LANG = "local-replica-lang-v1";

  const state = {
    lang: localStorage.getItem(LS_LANG) || "zh",
    ready: false,
    projectTab: "business",
  };

  const $ = (sel, el = document) => el.querySelector(sel);

  function t(zh, en) {
    return state.lang === "en" ? en : zh;
  }

  function esc(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function about() {
    return DATA.about || {};
  }

  function pair(obj, zhKey, enKey, fallbackZh, fallbackEn) {
    const src = obj || {};
    return t(src[zhKey] || fallbackZh || "", src[enKey] || fallbackEn || src[zhKey] || fallbackZh || "");
  }

  function listPair(item, fallbackZh, fallbackEn) {
    if (item && typeof item === "object") return t(item.zh || item.titleZh || fallbackZh || "", item.en || item.titleEn || fallbackEn || item.zh || fallbackZh || "");
    if (typeof item === "string" && item) return item;
    return t(fallbackZh || "", fallbackEn || fallbackZh || "");
  }

  function empty(key) {
    const e = DATA.site.empty;
    return e[key + (state.lang === "en" ? "En" : "Zh")] || e.genericZh;
  }

  async function loadJSON(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error("load fail " + path);
    return res.json();
  }

  async function boot() {
    const root = document.querySelector("script[data-root]")?.dataset.root || "./";
    const files = [
      ["site", "data/site.json"],
      ["home", "data/home.json"],
      ["ledger", "data/ledger.json"],
      ["ledgerResearch", "data/ledger-research.json"],
      ["researchMap", "data/researchMap.json"],
      ["blog", "data/blog-index.json"],
      ["changelog", "data/changelog.json"],
      ["internetMap", "data/internetMap.json"],
      ["industryTop", "data/industryTop.json"],
      ["crowdfunding", "data/crowdfunding.json"],
      ["techTree", "data/tech-tree.json"],
      ["firsthand", "data/firsthand.json"],
      ["consult", "data/consult.json"],
      ["about", "data/about.json"],
    ];
    if (window.__LOCAL_REPLICA_DATA__) {
      Object.assign(DATA, window.__LOCAL_REPLICA_DATA__);
    } else {
      await Promise.all(files.map(async ([k, p]) => { DATA[k] = await loadJSON(root + p); }));
    }
    state.ready = true;
    renderChrome();
    route();
    window.addEventListener("hashchange", route);
  }

  function parseRoute() {
    let raw = location.hash.replace(/^#\/?/, "");
    if (location.pathname.includes("/en/")) state.lang = "en";
    const qIndex = raw.indexOf("?");
    let path = raw;
    let query = {};
    if (qIndex >= 0) {
      path = raw.slice(0, qIndex);
      new URLSearchParams(raw.slice(qIndex + 1)).forEach((v, k) => (query[k] = v));
    }
    path = path.replace(/\/$/, "");
    return { parts: path ? path.split("/") : [], query, path };
  }

  function setLang(lang) {
    state.lang = lang;
    localStorage.setItem(LS_LANG, lang);
    renderChrome();
    route();
  }

  function isActive(navPath, currentPath) {
    const clean = navPath.replace(/^#\/?/, "").replace(/\/$/, "");
    if (clean === "") return currentPath === "" || currentPath === "/";
    return currentPath === clean || currentPath.startsWith(clean + "/");
  }

  function navLinksHtml(current) {
    return DATA.site.nav
      .map((n) => {
        const label = t(n.labelZh, n.labelEn);
        const active = isActive(n.path, current) ? "active" : "";
        return `<a class="${active}" href="${n.path}">${label}</a>`;
      })
      .join("");
  }

  function renderChrome() {
    const brand = DATA.site.brand;
    const { path } = parseRoute();
    $("#brand-name").textContent = t(brand.nameZh, brand.nameEn);
    if ($("#brand-sub")) $("#brand-sub").textContent = t(brand.subZh || "Xingyu", brand.subEn || "Xingyu");
    const links = navLinksHtml(path);
    $("#nav-desktop").innerHTML = links;
    if ($("#nav-mobile-row")) {
      // 「创业科技树」按钮放在窄屏导航行内，参与换行（与参考站一致）；重绘链接时保留按钮
      const row = $("#nav-mobile-row");
      const techMobile = $("#tech-btn-mobile");
      row.innerHTML = links;
      if (techMobile) row.appendChild(techMobile);
    }
    $("#nav-drawer").innerHTML =
      links +
      (DATA.site.footerLinks || [])
        .map((l) => `<a href="${l.path}">${t(l.labelZh, l.labelEn)}</a>`)
        .join("");
    $("#tech-btn").textContent = t("创业科技树", "Tech Tree");
    if ($("#tech-btn-mobile")) $("#tech-btn-mobile").textContent = t("创业科技树", "Tech Tree");
    if ($("#lang-label")) $("#lang-label").textContent = state.lang === "zh" ? "中" : "EN";
    renderFooter();
  }


  // 页脚平台通用图标：本地手绘 SVG，不链接任何账号
  const svgWrap = (inner) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">${inner}</svg>`;
  const PLATFORM_ICONS = [
    { name: "WeChat", svg: svgWrap('<path d="M9.2 3.5C4.9 3.5 1.5 6.4 1.5 10c0 2 1.1 3.8 2.8 5l-.7 2.3 2.6-1.3c.9.3 1.9.5 3 .5h.6a6 6 0 0 1-.2-1.6c0-3.6 3.4-6.4 7.6-6.4h.5C16.9 5.6 13.4 3.5 9.2 3.5zm-2.6 4a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm5.3 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/><path d="M22.5 14.8c0-3-2.9-5.4-6.4-5.4s-6.4 2.4-6.4 5.4 2.9 5.4 6.4 5.4c.8 0 1.6-.1 2.3-.4l2.2 1.1-.6-1.9c1.5-1 2.5-2.5 2.5-4.2zm-8.5-1.3a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8zm4.3 0a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8z"/>') },
    { name: "Bilibili", svg: svgWrap('<path d="M7.3 2.3 9.8 4.8H6.9L4.4 2.3a1 1 0 0 1 1.4-1.4zm9.4 0-2.5 2.5h2.9l2.5-2.5a1 1 0 0 0-1.4-1.4z" transform="translate(0 1)"/><path fill-rule="evenodd" d="M5 6h14a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4zm0 2a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2H5z"/><rect x="7" y="11" width="2" height="4" rx="1"/><rect x="15" y="11" width="2" height="4" rx="1"/>') },
    { name: "WeChat Channels", svg: svgWrap('<path fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" d="M4.4 3.2 C3.2 5.6 3 9.8 3.5 13 C3.9 16 5 18.8 6.5 20.2 C7.8 21.3 9.4 20.4 10.4 18.4 C11.8 15.8 13 12.8 12 10 C11 7.4 7.4 4.6 4.4 3.2 Z"/><path fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" d="M 19.6 3.2 C 20.8 5.6 21 9.8 20.5 13 C 20.1 16 19 18.8 17.5 20.2 C 16.2 21.3 14.6 20.4 13.6 18.4 C 12.2 15.8 11 12.8 12 10 C 13 7.4 16.6 4.6 19.6 3.2 Z"/>') },
    { name: "Douyin", svg: svgWrap('<path d="M14 2h3.1c.3 2.4 1.9 4.2 4.4 4.5v3.1c-1.6-.1-3.1-.6-4.4-1.5v6.6a6.3 6.3 0 1 1-6.3-6.3c.3 0 .6 0 .9.1v3.2a3.2 3.2 0 1 0 2.3 3V2z"/>') },
    { name: "Kuaishou", svg: svgWrap('<path d="M18.315 12.264c2.33 0 4.218 1.88 4.218 4.2V19.8c0 2.32-1.888 4.2-4.218 4.2h-6.202a4.218 4.218 0 0 1-4.023-2.938l-3.676 1.833a2.04 2.04 0 0 1-2.731-.903 2.015 2.015 0 0 1-.216-.907v-5.94a2.03 2.03 0 0 1 2.035-2.024 2.044 2.044 0 0 1 .919.218l3.673 1.85a4.218 4.218 0 0 1 4.02-2.925zm-.062 2.162h-6.078c-1.153 0-2.09.921-2.108 2.065v3.247c0 1.148.925 2.081 2.073 2.1h6.113c1.153 0 2.09-.922 2.109-2.065v-3.247a2.104 2.104 0 0 0-2.074-2.1zM4.18 15.72a.554.554 0 0 0-.555.542v3.734a.556.556 0 0 0 .798.496l.01-.004 3.463-1.756V17.51l-3.467-1.73a.557.557 0 0 0-.249-.06zM9.28 0a5.667 5.667 0 0 1 4.98 2.965 4.921 4.921 0 0 1 3.36-1.317c2.714 0 4.913 2.177 4.913 4.863 0 2.686-2.2 4.863-4.912 4.863a4.921 4.921 0 0 1-3.996-2.034 5.651 5.651 0 0 1-4.345 2.034c-3.131 0-5.67-2.546-5.67-5.687C3.61 2.546 6.149 0 9.28 0Zm8.34 3.926c-1.441 0-2.61 1.157-2.61 2.585s1.169 2.585 2.61 2.585c1.443 0 2.612-1.157 2.612-2.585s-1.169-2.585-2.611-2.585zM9.28 2.287a3.395 3.395 0 0 0-3.39 3.4c0 1.877 1.518 3.4 3.39 3.4a3.395 3.395 0 0 0 3.39-3.4c0-1.878-1.518-3.4-3.39-3.4z"/>') },
    { name: "Zhihu", svg: svgWrap('<mask id="xy-zhihu-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect x="1" y="1" width="22" height="22" rx="5" fill="#fff"/><text x="12" y="12.5" text-anchor="middle" dominant-baseline="central" font-size="15" font-weight="700" font-family="Noto Sans CJK SC, Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif" fill="#000">知</text></mask><rect x="1" y="1" width="22" height="22" rx="5" fill="currentColor" mask="url(#xy-zhihu-cut)"/>') },
    { name: "Xiaohongshu", svg: svgWrap('<text x="12" y="12.6" text-anchor="middle" dominant-baseline="central" font-size="8.6" font-weight="900" letter-spacing="-0.2" font-family="Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif" fill="currentColor" stroke="currentColor" stroke-width="0.5" paint-order="stroke">小红书</text>') },
    { name: "YouTube", svg: svgWrap('<path fill-rule="evenodd" d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3-5.2 3z"/>') },
    { name: "LinkedIn", svg: svgWrap('<path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>') },
    { name: "GitHub", svg: svgWrap('<path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.7.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/>') },
  ];

  function renderFooter() {
    const brand = DATA.site.brand;
    const links = DATA.site.footerLinks || [];
    const f = DATA.site.footer || {};
    const contentLinks = links.slice(0, 5);
    const platformIcons = PLATFORM_ICONS;
    $("#site-footer").innerHTML = `
      <div class="footer-inner">
        <div class="footer-brand">
          <div class="name-row">
            <span class="name">${t(brand.nameZh, brand.nameEn)}</span>
            <span class="en">${t(brand.subZh || "Xingyu", brand.subEn || "Xingyu")}</span>
          </div>
          <div class="vision-line">${t("愿景", "Vision")} · ${t(brand.sloganZh || "", brand.sloganEn || "")}</div>
          <p class="desc">${t(brand.taglineZh, brand.taglineEn)}</p>
          <div class="find-me">${t(f.findMeZh || "在各个平台找到我", f.findMeEn || "Find me on platforms")}</div>
          <div class="platform-icons" aria-label="${t("平台占位", "Platform placeholders")}">
            ${platformIcons.map((ic) => `<span class="platform-icon" role="img" aria-label="${ic.name}" title="${ic.name}">${ic.svg}</span>`).join("")}
          </div>
        </div>
        <div class="footer-cols">
          <div>
            <h4>${t(f.colContentZh || "内容", f.colContentEn || "Content")}</h4>
            ${contentLinks.map((l) => `<a href="${l.path}">${t(l.labelZh, l.labelEn)}</a>`).join("")}
          </div>
          <div>
            <h4>${t(f.colContactZh || "找我", f.colContactEn || "Contact")}</h4>
            <p class="footer-contact-line">${esc(t(f.contactLineZh || "联系方式还没填写。", f.contactLineEn || "Contact details not filled yet."))}</p>
            <p class="footer-contact-line muted">${esc(t(f.contactHintZh || "邮箱 / 微信占位", f.contactHintEn || "Email / WeChat placeholder"))}</p>
          </div>
        </div>
      </div>
      <div class="footer-bottom">© ${t(brand.nameZh, brand.nameEn)}</div>`;
  }

  function counts() {
    const biz = DATA.ledger.ledgerRows || [];
    const res = DATA.ledgerResearch.ledgerRows || [];
    const all = [...biz, ...res];
    return {
      business: biz.length,
      research: res.length,
      notStarted: all.filter((r) => r.status === "未开始" || r.status === "Not started").length,
      sealed: all.filter((r) => r.status === "已结束" || r.status === "搁置" || r.graveTag).length,
      total: all.length,
    };
  }

  function statusBadge(status) {
    const map = { 未开始: "new", 进行中: "run", 搁置: "pause", 已结束: "done" };
    return `<span class="badge ${map[status] || ""}">${status || "—"}</span>`;
  }

  function breadcrumb(items) {
    return `<div class="breadcrumb">${items
      .map((it, i) =>
        i === items.length - 1
          ? `<span>${it.label}</span>`
          : `<a href="${it.href}">${it.label}</a> / `
      )
      .join("")}</div>`;
  }

  function pixelDots(seed) {
    const cells = [];
    for (let i = 0; i < 30; i++) { // 点阵格数与参考站一致（30 格），计数仍为 0
      const on = ((seed * 17 + i * 13) % 7) > 4;
      cells.push(`<i class="${on ? "on" : ""}"></i>`);
    }
    return `<div class="pixel-dots">${cells.join("")}<span class="pix-delta">+0</span></div>`;
  }

  function renderHome() {
    const h = DATA.home;
    const c = counts();
    const sh = h.statHints;
    const note = t(h.hero.noteZh, h.hero.noteEn).replace("{n}", String(c.total));
    const lineIcon = (d) => "<svg width='28' height='28' viewBox='0 0 24 24' fill='none' stroke='#fbbf24' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='" + d + "'></path></svg>";
    const icons = [
      lineIcon("M4 4h11a4 4 0 014 4v12a2 2 0 01-2 2H6a2 2 0 01-2-2V4zM8 8h6M8 12h6M8 16h4"),
      lineIcon("M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"),
      lineIcon("M12 8V4M8 4h8M6 8h12a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2v-6a2 2 0 012-2zM9 14h.01M15 14h.01"),
      lineIcon("M4 6a2 2 0 012-2h12a2 2 0 012 2v8a2 2 0 01-2 2H9l-5 4V6zM8 9h8M8 12h5"),
    ];
    const articles = h.articles || {};
    const slots = Number(articles.slotCount || 3);
    const posts = ((DATA.blog && DATA.blog.posts) || []).filter(Boolean);
    return `
      <section class="hero-split">
        <div class="hero-copy">
          <h1 class="hero-title">
            ${t(h.hero.titleLeadZh, h.hero.titleLeadEn)}
            <span class="hi">${t(h.hero.titleHighlightZh, h.hero.titleHighlightEn)}</span>
          </h1>
          <p class="hero-sub">${t(h.hero.subtitleZh, h.hero.subtitleEn)}</p>
          <a class="btn-cta" href="${h.hero.ctaPath}">${t(h.hero.ctaZh, h.hero.ctaEn)}</a>
        </div>
        <div class="hero-stats">
          <div class="stat-grid">
            <div class="stat-card featured">
              <span class="live-dot gold"></span>
              <div class="n">${c.business}</div>
              <div class="l">${t(sh.businessZh, sh.businessEn)}</div>
              <div class="d">${t(sh.businessDescZh, sh.businessDescEn)}</div>
              ${pixelDots(1)}
            </div>
            <div class="stat-card sky">
              <span class="live-dot sky"></span>
              <div class="n">${c.research}</div>
              <div class="l">${t(sh.researchZh, sh.researchEn)}</div>
              <div class="d">${t(sh.researchDescZh, sh.researchDescEn)}</div>
              ${pixelDots(2)}
            </div>
            <div class="stat-card plain">
              <span class="live-dot"></span>
              <div class="n">${c.notStarted}</div>
              <div class="l">${t(sh.notStartedZh, sh.notStartedEn)}</div>
              <div class="d">${t(sh.notStartedDescZh, sh.notStartedDescEn)}</div>
              ${pixelDots(3)}
            </div>
            <div class="stat-card plain">
              <span class="live-dot"></span>
              <div class="n">${c.sealed}</div>
              <div class="l">${t(sh.sealedZh, sh.sealedEn)}</div>
              <div class="d">${t(sh.sealedDescZh, sh.sealedDescEn)}</div>
              ${pixelDots(4)}
            </div>
          </div>
          <div class="hero-note"><span class="dot"></span><span>${note}</span></div>
        </div>
      </section>

      <section class="section-band">
        <div class="band-inner center-text">
          <div class="mission-label">${t(h.mission.labelZh, h.mission.labelEn)}</div>
          <h2 class="mission-title">${t(h.mission.titleZh, h.mission.titleEn)}</h2>
          <p class="mission-desc center-block">${t(h.mission.descZh, h.mission.descEn)}</p>
          <div class="step-row center-row with-arrows">
            ${h.steps.map((s, i) => {
              const last = i === h.steps.length - 1;
              return `${i ? '<span class="step-arrow" aria-hidden="true">→</span>' : ""}<a class="step-chip${last ? " highlight" : ""}" href="${s.path}">${t(s.labelZh, s.labelEn)}</a>`;
            }).join("")}
          </div>
          <div class="showcase cols-4">
            ${h.showcase.map((s, i) => `
              <a class="showcase-card reveal" href="${s.path}" style="--delay:${i * 0.08}s">
                <div class="card-top">
                  <span class="card-icon" aria-hidden="true">${icons[i] || "✦"}</span>
                  <span class="card-badge">0${i + 1} · ${t(s.stepZh, s.stepEn)}</span>
                </div>
                <h3>${t(s.titleZh, s.titleEn)}</h3>
                <div class="meta"><span class="meta-dot"></span>${t(s.whenZh || s.stepZh, s.whenEn || s.stepEn)}</div>
                <p>${t(s.descZh, s.descEn)}</p>
                <div class="go">${t(s.ctaZh || "打开 →", s.ctaEn || "Open →")}</div>
              </a>`).join("")}
          </div>
        </div>
      </section>

      <section class="section questions-section">
        <div class="section-rule"></div>
        <div class="center-text">
          <div class="mission-label">${t(h.questions.labelZh || "", h.questions.labelEn || "")}</div>
          <h2 class="mission-title">${t(h.questions.titleZh, h.questions.titleEn)}</h2>
          <p class="mission-desc center-block">${t(h.questions.descZh || "", h.questions.descEn || "")}</p>
        </div>
        <div class="q-grid cols-3">
          ${h.questions.items.map((q, i) => `
            <div class="q-card reveal" style="--delay:${i * 0.1}s">
              <div class="meta gold">${t(q.labelZh || "", q.labelEn || "")}</div>
              <h3>${t(q.qZh, q.qEn)}</h3>
              <p>${t(q.aZh, q.aEn)}</p>
            </div>`).join("")}
        </div>
        <div class="questions-cta center-text">
          <p>${t(h.questions.ctaZh || "", h.questions.ctaEn || "")}</p>
          <a class="btn-cta" href="${h.questions.ctaPath || "#/about?contact=1"}">${t(h.questions.ctaBtnZh || "去联系区聊聊 →", h.questions.ctaBtnEn || "Contact →")}</a>
        </div>
      </section>

      <section class="section articles-section">
        <div class="articles-head">
          <div>
            <div class="mission-label">${t(articles.labelZh || "最新文章", articles.labelEn || "Latest")}</div>
            <h2 class="mission-title tight">${t(articles.titleZh || "有料的创业内容", articles.titleEn || "Useful writing")}</h2>
          </div>
          <a class="all-link" href="${articles.allPath || "#/research-map"}">${t(articles.allZh || "全部文章 →", articles.allEn || "All posts →")}</a>
        </div>
        <div class="article-grid">
          ${posts.length ? posts.slice(0, Math.max(slots, posts.length)).map((p) => `
            <a class="empty-card" href="#/blog/${esc(p.slug || p.id || "")}">
              <h3>${esc(t(p.titleZh || p.title || "", p.titleEn || p.titleZh || p.title || ""))}</h3>
              <p class="muted">${esc(t(p.summaryZh || p.summary || "", p.summaryEn || p.summaryZh || p.summary || ""))}</p>
            </a>`).join("") : Array.from({ length: slots }).map(() => `
            <div class="empty-card">
              <div class="empty">${empty("article")}</div>
            </div>`).join("")}
        </div>
      </section>

      <section class="section-band closing-band">
        <div class="band-inner center-text">
          <h2 class="mission-title">${t(h.contactBlock.titleZh, h.contactBlock.titleEn)}</h2>
          <p class="mission-desc center-block">${t(h.contactBlock.descZh || h.contactBlock.bodyZh, h.contactBlock.descEn || h.contactBlock.bodyEn)}</p>
          <div class="gold-note">${t(h.contactBlock.badgeZh || empty("contact"), h.contactBlock.badgeEn || empty("contact"))}</div>
          <div class="closing-actions">
            <a class="btn-cta" href="${h.contactBlock.primaryPath || "#/about?contact=1"}">${t(h.contactBlock.primaryZh || "加我聊聊 →", h.contactBlock.primaryEn || "Say hello →")}</a>
            <a class="btn-ghost-lg" href="${h.contactBlock.secondaryPath || "#/projects"}">${t(h.contactBlock.secondaryZh || "再看看项目", h.contactBlock.secondaryEn || "See projects")}</a>
          </div>
        </div>
      </section>
    `;
  }

  function renderResearchMap() {
    const d = DATA.researchMap;
    const intro = d.researchMapIntro;
    const cards = d.entryCards || [];
    // 顺序与参考站一致：待看、收藏、已读、不看、全部（末尾）；无「阅读状态」标签
    // fix12：参考站按钮文字后带计数（待看34 / 收藏0 / 已读0 / 不看0 / 全部34）。
    // 本地文章为空，计数全部为 0；计数按已有文章数算，不补文章。
    const posts = ((DATA.blog && DATA.blog.posts) || []).filter(Boolean);
    const articleCount = posts.length;
    const filtersStatus = [
      [t("待看", "To read"), articleCount],
      [t("收藏", "Saved"), 0],
      [t("已读", "Read"), 0],
      [t("不看", "Hidden"), 0],
      [t("全部", "All"), articleCount],
    ];
    const filtersDepth = [
      t("全部深度", "All depths"),
      t("1 星 · 轻读", "1 star · Light"),
      t("2 星 · 拆解", "2 stars · Breakdown"),
      t("3 星 · 深读", "3 stars · Deep"),
    ];
    const emptySlots = Array.from({ length: 3 }).map(() => `
      <div class="empty-card post-slot">
        <div class="empty">${empty("article")}</div>
      </div>`).join("");
    const unfinishedSlots = Array.from({ length: 2 }).map(() => `
      <div class="empty-card unfinished-slot">
        <div class="empty">${empty("research")}</div>
      </div>`).join("");
    return `
      <div class="page-hero center page-narrow-research">
        <div class="page-kicker">${t(intro.kicker || "商业研究", "Business Research")}</div>
        <h1 class="page-title page-title-row"><span class="emoji">🧭</span><span>${t(intro.titleZh, intro.titleEn)}</span></h1>
        <p class="page-sub">${t(intro.subtitleZh, intro.subtitleEn)}</p>
        <div class="search-wrap">
          <svg class="search-icon search-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          <input class="search" type="search" placeholder="${t("搜索文章标题 / 正文内容…", "Search article titles / body…")}" disabled />
        </div>
      </div>
      <div class="map-list page-narrow-research">
        ${cards.map((c) => `
          <a class="map-card" href="${c.path}">
            <div class="map-icon">${c.icon || ""}</div>
            <div class="map-body">
              <div class="map-label">${t(c.labelZh, c.labelEn)}</div>
              <h3>${t(c.titleZh, c.titleEn)}</h3>
              <p>${t(c.descZh, c.descEn)}</p>
            </div>
            <div class="go">${t("打开 →", "Open →")}</div>
          </a>`).join("")}
      </div>
      <section class="section posts-section page-narrow-research">
        <div class="posts-head">
          <h2>${t(`📄 已整理文章（${articleCount}）`, `📄 Articles collected (${articleCount})`)}</h2>
          <span class="muted">${t("阅读状态只存在你自己的浏览器里，换设备不同步", "Reading state stays in this browser only")}</span>
        </div>
        <div class="filter-bar status-filters">
          ${filtersStatus.map(([f, n], i) => `<button class="filter-chip${i === 0 ? " active" : ""}" type="button" disabled>${f}<span class="filter-count">${n}</span></button>`).join("")}
        </div>
        <div class="filter-bar">
          <span class="filter-label">${t("阅读深度", "Reading depth")}</span>
          ${filtersDepth.map((f, i) => `<button class="filter-chip${i === 0 ? " active" : ""}" type="button" disabled>${f}</button>`).join("")}
        </div>
        <div class="article-grid">${posts.length ? posts.map((p) => `
          <a class="empty-card post-slot" href="#/blog/${esc(p.slug || p.id || "")}">
            <h3>${esc(t(p.titleZh || p.title || "", p.titleEn || p.titleZh || p.title || ""))}</h3>
            <p class="muted">${esc(t(p.summaryZh || p.summary || "", p.summaryEn || p.summaryZh || p.summary || ""))}</p>
          </a>`).join("") : emptySlots}</div>
      </section>
      <section class="section unfinished-section page-narrow-research">
        <div class="unfinished-head center-text">
          <div class="unfinished-kicker">${t("还在路上", "Still open")}</div>
          <h2 class="unfinished-title">${t("未完成", "Unfinished")}</h2>
          <p class="unfinished-desc muted">${t("还没想完的问题，先记在这儿。", "Notes that are not finished yet.")}</p>
        </div>
        <div class="unfinished-grid">${unfinishedSlots}</div>
      </section>
    `;
  }

  function renderBlogDetail(slug) {
    const post = ((DATA.blog && DATA.blog.posts) || []).find((p) => (p.slug || p.id) === slug);
    const title = post ? t(post.titleZh || post.title || slug, post.titleEn || post.titleZh || post.title || slug) : t("文章详情", "Article");
    const body = post ? t(post.bodyZh || post.body || "", post.bodyEn || post.bodyZh || post.body || "") : "";
    return `
      ${breadcrumb([
        { href: "#/research-map", label: t("商业研究", "Research") },
        { href: `#/blog/${slug}`, label: post ? title : (slug || t("文章", "Article")) },
      ])}
      <h1 class="page-title">${esc(title)}</h1>
      ${post && body ? `<div class="about-card"><p>${esc(body)}</p></div>` : `<div class="empty">${empty("article")}</div>`}
    `;
  }

  function renderUnfinished(id) {
    return `
      ${breadcrumb([
        { href: "#/research-map", label: t("商业研究", "Research") },
        { href: `#/unfinished/${id || ""}`, label: id || "unfinished" },
      ])}
      <h1 class="page-title">${t("未完成研究", "Unfinished research")}</h1>
      <div class="empty">${empty("research")}</div>
    `;
  }

  function renderResearchKey(key) {
    return `
      ${breadcrumb([
        { href: "#/research-map", label: t("商业研究", "Research") },
        { href: `#/research/${key || ""}`, label: key || "research" },
      ])}
      <h1 class="page-title">${t("研究详情", "Research detail")}</h1>
      <div class="empty">${empty("research")}</div>
    `;
  }

  function renderProjects(query) {
    const view = query.view || "all";
    const tab = state.projectTab || "business";
    const biz = DATA.ledger.ledgerRows || [];
    const res = DATA.ledgerResearch.ledgerRows || [];
    const all = [...biz.map((r) => ({ ...r, _kind: "biz" })), ...res.map((r) => ({ ...r, _kind: "res" }))];
    const grave = all.filter((r) => r.graveTag || r.status === "已结束" || r.status === "搁置");

    let list = tab === "research" ? res : tab === "index" ? all : tab === "timeline" ? all : biz;
    if (view === "grave") list = grave;

    const head = `
      <thead><tr>
        <th>${t("序号", "#")}</th>
        <th>${t("项目名称", "Name")}</th>
        <th>${t("项目定位", "Pitch")}</th>
        <th>${t("最后更新", "Updated")}</th>
      </tr></thead>`;

    const bodyRows = (rows) => rows.map((r) => `<tr style="cursor:pointer" onclick="location.hash='#/ledger/${r.id}'">
        <td>${r.seq ?? "—"}</td>
        <td>${r.name || empty("generic")}</td>
        <td class="muted">${r.pitch || "—"}</td>
        <td class="muted">${r.updated || r.start || "—"}</td>
      </tr>`).join("");

    const group = (title, note, rows) => `
      <section class="ledger-group carded">
        <div class="ledger-group-head">
          <div class="ledger-group-title-row">
            <h2>${title}</h2>
            <span class="muted">${rows.length}</span>
          </div>
          ${note ? `<p class="muted">${note}</p>` : ""}
        </div>
        <div class="table-wrap"><table>
          ${head}
          <tbody>
            ${rows.length ? bodyRows(rows) : `<tr><td colspan="4" class="muted">${t("这个分类下暂时没有项目。", "No projects in this group yet.")}</td></tr>`}
          </tbody>
        </table></div>
      </section>`;

    let body = "";
    if (tab === "timeline") {
      body = `<div class="empty">${t("从 2024 年到现在：每个项目什么时候开始、投入了多久、什么结果", "Timeline appears once rows exist.")}</div>`;
    } else if (tab === "index") {
      body = group(t("编号总表", "Numbered index"), "", list);
    } else if (view === "grave") {
      body = group(t("已封存", "Sealed"), t("有结论的：做成了的、做下去失败了没法做的、想清楚后判定不做的。", ""), list);
    } else {
      const running = list.filter((r) => r.status === "进行中");
      const ended = list.filter((r) => r.status === "已结束");
      const shelved = list.filter((r) => r.status === "搁置");
      const todo = list.filter((r) => r.status === "未开始");
      body =
        group(t("进行中", "In progress"), "", running) +
        group(t("已结束", "Ended"), t("有结论的：做成了的、做下去失败了没法做的、想清楚后判定不做的。", ""), ended) +
        group(t("搁置", "Shelved"), t("开过头但停住了：有的缺条件，有的没想清楚，有的别的原因推不动。没有结论，随时可能重新捡起来。", ""), shelved) +
        group(t("未开始", "Not started"), "", todo);
    }

    return `
      <div class="page-hero center page-narrow-projects">
        <div class="page-kicker">${t("项目公开 · 实时 + 复盘 · 统一展示区", "PUBLIC PROJECTS · LIVE + POST-MORTEMS")}</div>
        <h1 class="page-title page-title-row"><span class="emoji">📂</span><span>${view === "grave" ? t("失败封存", "Sealed") : t("项目公开", "Public Projects")}</span></h1>
        <div class="search-wrap">
          <svg class="search-icon search-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          <input class="search" type="search" placeholder="${t("搜索 #编号 / 项目名称 / 文章内容…", "Search #id / name…")}" disabled />
        </div>
      </div>
      <div class="tabs center-row tab-shell page-narrow-projects">
        <button class="tab ${tab === "business" && view !== "grave" ? "active" : ""}" data-ptab="business">${t("🏢 商业项目", "Business")}</button>
        <button class="tab ${tab === "research" && view !== "grave" ? "active" : ""}" data-ptab="research">${t("🔬 研究项目", "Research")}</button>
        <button class="tab ${tab === "timeline" ? "active" : ""}" data-ptab="timeline">${t("🕒 项目时间", "Timeline")}</button>
        <button class="tab ${tab === "index" ? "active" : ""}" data-ptab="index">${t("🧭 编号总表", "Index")}</button>
      </div>
      <div class="status-pills center-row page-narrow-projects">
        <span class="pill green">${t(`${list.filter((r) => r.status === "进行中").length} 个在册项目`, `${0} active`)}</span>
        <span class="pill gray">${t(`${list.length} 项已填写`, `${list.length} filled`)}</span>
        <a class="pill rose" href="#/projects?view=grave">${t(`${grave.length} 个已封存`, `${grave.length} sealed`)}</a>
      </div>
      <div class="page-narrow-projects">${body}
      <div class="about-card projects-note">
        <h3>${t("说明", "Note")}</h3>
        <div class="empty">${empty("generic")}</div>
      </div></div>
    `;
  }

  function findLedger(id) {
    const a = (DATA.ledger.ledgerRows || []).find((r) => r.id === id);
    if (a) return a;
    return (DATA.ledgerResearch.ledgerRows || []).find((r) => r.id === id) || null;
  }

  function renderLedgerDetail(id) {
    const row = id ? findLedger(id) : null;
    return `
      ${breadcrumb([
        { href: "#/projects", label: t("项目公开", "Projects") },
        { href: `#/ledger/${id || ""}`, label: row?.name || id || "ledger" },
      ])}
      <h1 class="page-title">${row?.name || t("项目详情", "Project detail")}</h1>
      <div class="about-card">
        <div class="muted">${t("编号", "Seq")} · ${row?.seq ?? "—"} · ${row ? statusBadge(row.status) : "—"}</div>
        <div class="muted" style="margin-top:8px">${t("起止", "Span")} · ${row?.start || "—"} · ${t("投入天数", "Days")} · ${row?.days ?? "—"}</div>
        <p class="muted" style="margin-top:12px">${row?.pitch || empty("generic")}</p>
      </div>
      <h2 style="margin-top:24px">${t("详情分区", "Detail sections")}</h2>
      <div class="empty">${empty("detail")}</div>
    `;
  }

  function renderLedgerFile(id, file) {
    return `
      ${breadcrumb([
        { href: `#/ledger/${id}`, label: id || "ledger" },
        { href: `#/ledger/${id}/${file}`, label: file || "file" },
      ])}
      <h1 class="page-title">${t("附件", "Attachment")}</h1>
      <div class="empty">${empty("attachment")}</div>
    `;
  }

  function treeProgress() {
    try { return JSON.parse(localStorage.getItem(LS_TREE) || "{}"); } catch { return {}; }
  }

  function treeHasProject() {
    const prog = treeProgress();
    return !!(prog && prog.projectName);
  }

  function renderTechTree() {
    const d = DATA.techTree;
    const prog = treeProgress();
    const hasProject = treeHasProject();
    const hero = `
      <div class="page-hero center page-narrow-tech">
        <div class="page-kicker">${d.intro.kicker}</div>
        <h1 class="page-title">${t(d.intro.titleZh, d.intro.titleEn)}</h1>
        <p class="tech-vision">${t(d.intro.visionZh || "", d.intro.visionEn || "")}</p>
        <p class="page-sub">${t(d.intro.subtitleZh, d.intro.subtitleEn)}</p>
      </div>`;
    if (!hasProject) {
      return `
        ${hero}
        <div class="tech-create max-w-form">
          <div class="tech-create-card">
            <p class="tech-create-rocket" aria-hidden="true">🚀</p>
            <h2 class="tech-create-title">${t("创建你的第一个项目", "Create your first project")}</h2>
            <p class="tech-create-desc">${t("每个项目都有独立的科技树进度、逐条填写、笔记库和每日打卡，随时切换、互不干扰。", "Every project gets its own tech tree progress, item-by-item answers, notes and daily check-ins. Switch between them any time; they don't interfere with each other.")}</p>
            <form id="tree-create-form" class="tech-create-form" autocomplete="off">
              <div class="tech-field">
                <label>${t("项目叫什么？", "Project name?")}</label>
                <input name="name" type="text" required maxlength="80" placeholder="${t("例：双语对照翻译插件", "e.g. bilingual translation plugin")}" />
              </div>
              <div class="tech-field">
                <label>${t("一句话目标（可选）", "One-line goal (optional)")}</label>
                <input name="goal" type="text" maxlength="160" placeholder="${t("例：为读外文的人，做真正好用的网页双语对照翻译", "e.g. a really good bilingual web translator")}" />
              </div>
              <button class="btn-create" type="submit" disabled>${t("创建并开始解锁 →", "Create and unlock →")}</button>
            </form>
          </div>
        </div>`;
    }
    const stages = prog.stages || {};
    return `
      ${hero}
      <div class="tech-toolbar">
        <div class="muted">${t("当前项目", "Current project")} · <strong>${prog.projectName || ""}</strong>${prog.projectGoal ? " · " + prog.projectGoal : ""}</div>
        <button class="btn-ghost" id="tree-reset" type="button">${t("重置当前项目进度", "Reset progress")}</button>
      </div>
      <div class="stage-grid">
        ${d.stages
          .map((s) => {
            const done = !!stages[s.id];
            return `<div class="stage ${done ? "done" : ""}" data-stage="${s.id}">
              <span class="check">${done ? "✓" : ""}</span>
              <div class="muted">${s.no}</div>
              <h3>${t(s.titleZh, s.titleEn)}</h3>
              <p class="muted">${t(s.descZh, s.descEn)}</p>
            </div>`;
          })
          .join("")}
      </div>
    `;
  }

  function renderMapLike(kind) {
    const map = { internet: DATA.internetMap, industry: DATA.industryTop, crowdfunding: DATA.crowdfunding }[kind];
    const intro = map.intro || {};
    const icon = intro.icon || ({ internet: "🧭", industry: "🏆", crowdfunding: "🎪" }[kind] || "");
    const badges = intro.badges || [];
    const howTitle = t(intro.howTitleZh || "怎么用这张表", intro.howTitleEn || "How to use this table");
    const howLead = t(intro.howLeadZh || "", intro.howLeadEn || "");
    const howFoot = t(intro.howFootZh || "", intro.howFootEn || "");
    const howItems = map.howTo || [];
    const categories = kind === "crowdfunding"
      ? (map.groups || []).map((g) => ({ id: g.id, nameZh: g.nameZh, nameEn: g.nameEn }))
      : (map.categories || []);
    const badgeHtml = badges.length
      ? `<div class="map-badges${kind === "crowdfunding" ? " map-badges-crowd" : ""}">${badges.map((b) => `<span class="map-badge">${t(b.zh || b, b.en || b.zh || b)}</span>`).join("")}</div>`
      : "";
    const noteParas = intro.noteParasZh ? t(intro.noteParasZh, intro.noteParasEn || intro.noteParasZh) : null;
    const noteScope = t(intro.noteScopeZh || "", intro.noteScopeEn || "");
    const noteHtml = kind === "crowdfunding" && noteParas
      ? `<section class="map-note map-wide">${noteParas.map((x) => `<p class="map-note-p">${x}</p>`).join("")}${noteScope ? `<p class="map-note-scope">${noteScope}</p>` : ""}</section>`
      : "";
    const howHtml = `
      <section class="map-how map-wide">
        <div class="map-how-head"><span class="map-how-rocket" aria-hidden="true">🚀</span><h2 class="map-how-title">${howTitle}</h2></div>
        ${howLead ? `<p class="map-how-lead">${howLead}</p>` : ""}
        <div class="map-how-grid${kind === "crowdfunding" ? " cols-4" : ""}">${howItems.map((h) => `
          <div class="map-how-card">
            <p class="map-how-card-title">${t(h.titleZh, h.titleEn)}</p>
            <p class="map-how-card-desc">${t(h.descZh || "", h.descEn || "")}</p>
          </div>`).join("")}</div>
        ${howFoot ? `<p class="map-how-foot">${howFoot}</p>` : ""}
      </section>`;
    // fix16e：众筹页「怎么用这张表」与分类切换之间，参考站有 4 张统计卡和搜索框（页面结构）。
    // 本地不搬对方的平台名、统计数字和来源，卡片内容一律「待补」。
    const crowdStatsHtml = kind === "crowdfunding"
      ? `<div class="crowd-stats map-wide">${[0, 1, 2, 3].map(() => `
          <div class="crowd-stat">
            <div class="crowd-stat-num">${t("待补", "Pending")}</div>
            <div class="crowd-stat-title">${t("待补", "Pending")}</div>
            <div class="crowd-stat-desc">${t("待补", "Pending")}</div>
            <div class="crowd-stat-src">${t("来源：待补", "Source: pending")}</div>
          </div>`).join("")}</div>
        <div class="crowd-search map-wide">
          <div class="crowd-search-box">
            <svg class="crowd-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
            <input class="crowd-search-input" type="search" placeholder="${t("搜平台 / 国家 / 品类（如 日本、桌游、股权）…", "Search platforms / countries / categories…")}" disabled />
          </div>
          <p class="crowd-search-note">${t("搜索是全局的，会跨所有页签找", "Search works across all tabs")}</p>
        </div>`
      : "";
    const switchLabel = t(intro.switchLabelZh || "", intro.switchLabelEn || "");
    const pagerNote = t(intro.pagerNoteZh || "", intro.pagerNoteEn || "");
    const tabsHtml = categories.length
      ? `<div class="map-switch map-wide">
          <div class="map-tabs" role="tablist">${switchLabel ? `<span class="map-switch-label">${switchLabel}</span>` : ""}${categories.map((c, i) => `<button class="map-chip${i === 0 ? " active" : ""}" type="button" role="tab" data-map-chip="${i}">${t(c.nameZh || c.name, c.nameEn || c.nameZh || c.name)}</button>`).join("")}</div>
          <div class="map-pager">
            <button class="map-pager-btn" type="button" data-map-step="-1" aria-label="上一个">←</button>
            <div class="map-pager-mid">
              <div><span class="map-pager-name">${t(categories[0].nameZh || categories[0].name, categories[0].nameEn || categories[0].nameZh)}</span><span class="map-pager-count">1 / ${categories.length}</span></div>
              ${pagerNote ? `<p class="map-pager-note">${pagerNote}</p>` : ""}
            </div>
            <button class="map-pager-btn" type="button" data-map-step="1" aria-label="下一个">→</button>
          </div>
        </div>`
      : "";
    const emptyBody = `<div class="map-empty-panel map-wide"><div class="empty">${empty("map")}</div></div>`;
    return `
      <div class="page-hero center page-narrow-map page-map-${kind} map-wide">
        <div class="page-kicker">${intro.kicker || ""}</div>
        <h1 class="page-title">${icon} ${t(intro.titleZh, intro.titleEn)}</h1>
        ${badgeHtml}
        <p class="page-sub">${t(intro.subtitleZh, intro.subtitleEn)}</p>
      </div>
      ${noteHtml}
      ${howHtml}
      ${crowdStatsHtml}
      ${tabsHtml}
      ${emptyBody}
    `;
  }

  function renderAbout(query) {
    const openContact = query.contact === "1";
    const a = about();
    const contact = a.contact || {};
    const group = a.group || {};
    const mode = a.mode || {};
    const press = a.press || {};
    const ph = empty("about");
    const contactPh = empty("contact");
    const phLine = pair(a, "placeholderLineZh", "placeholderLineEn", "关于还没写，这里先留位置。", "About body is left as a placeholder.");
    const phItem = pair(a, "placeholderItemZh", "placeholderItemEn", "条目占位", "Item placeholder");
    const keyPoint = pair(a, "keyPointZh", "keyPointEn", "关键点：", "Key point:");
    const pathCards = (a.paths && a.paths.length) ? a.paths : [
      { kind: "path1", icon: "🌱", labelZh: "第一条路 · 长期共创", labelEn: "Path 1 · Long-term build", titleZh: "在找愿意一起长期做的人", titleEn: "Looking for long-term partners", ctaZh: "我认同，聊聊一起做 →", ctaEn: "I agree — let's talk →" },
      { kind: "path2", icon: "🤝", labelZh: "第二条路 · 先说哪儿累", labelEn: "Path 2 · Where it hurts", titleZh: "你不用告诉我你怎么赚钱，只要告诉我你哪儿累", titleEn: "Tell me where it drains you", ctaZh: "我这儿有个费人的地方 →", ctaEn: "I have a pain point →" },
      { kind: "path3", icon: "🛠", labelZh: "第三条路 · 定制开发", labelEn: "Path 3 · Custom build", titleZh: "定制开发：有件明确的活，直接干", titleEn: "Custom build for a clear job", ctaZh: "有活要干，聊聊定制 →", ctaEn: "Discuss custom work →" },
      { kind: "why", icon: "❓", labelZh: "", labelEn: "", titleZh: "为什么是找我？", titleEn: "Why me?", ctaZh: "", ctaEn: "" },
    ];
    const numbered = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧"];
    const wechat = String(contact.wechat || "").trim();
    const email = String(contact.email || "").trim();
    const contactMain = (wechat || email)
      ? [wechat ? `${t("微信", "WeChat")} ${wechat}` : "", email].filter(Boolean).join(" · ")
      : contactPh;
    const groupValue = String(group.value || "").trim();
    function renderPathBody(p) {
      if (p.kind === "path1") {
        const looking = p.lookingFor && p.lookingFor.length ? p.lookingFor : [phItem, phItem, phItem, phItem];
        const notFit = p.notFit && p.notFit.length ? p.notFit : [phItem, phItem, phItem];
        return `
            <p class="path-desc">${esc(phLine)}</p>
            <div class="path-keybox"><p class="path-keybox-text"><span class="path-key-label">${esc(keyPoint)}</span> ${esc(phLine)}</p></div>
            <p class="path-list-title">${esc(pair(p, "lookingTitleZh", "lookingTitleEn", "我在找这样的你：", "Looking for:"))}</p>
            <ul class="path-list path-list-numbered">
              ${looking.map((item, i) => `<li>${numbered[i] || (i + 1) + "."} ${esc(listPair(item, phItem, phItem))}</li>`).join("")}
            </ul>
            <p class="path-list-title">${esc(pair(p, "notFitTitleZh", "notFitTitleEn", "暂时不太合适的：", "Not a fit if:"))}</p>
            <ul class="path-list path-list-muted">
              ${notFit.map((item) => `<li>${esc(listPair(item, phItem, phItem))}</li>`).join("")}
            </ul>
            <p class="path-note">${esc(phLine)}</p>
            <a class="btn-outline path-cta" href="#/about?contact=1">${esc(pair(p, "ctaZh", "ctaEn", "", ""))}</a>`;
      }
      if (p.kind === "path2") {
        const steps = p.steps && p.steps.length ? p.steps : [phItem, phItem, phItem];
        return `
            <p class="path-desc">${esc(phLine)}</p>
            <div class="path-keybox"><p class="path-keybox-text"><span class="path-key-label">${esc(keyPoint)}</span> ${esc(phLine)}</p></div>
            <p class="path-list-title">${esc(pair(p, "stepsTitleZh", "stepsTitleEn", "怎么往下走：", "Next steps:"))}</p>
            <ul class="path-list path-list-numbered">
              ${steps.map((item, i) => `<li>${numbered[i] || (i + 1) + "."} ${esc(listPair(item, phItem, phItem))}</li>`).join("")}
            </ul>
            <p class="path-note">${esc(phLine)}</p>
            <a class="btn-outline path-cta" href="#/about?contact=1">${esc(pair(p, "ctaZh", "ctaEn", "", ""))}</a>`;
      }
      if (p.kind === "path3") {
        return `
            <p class="path-desc">${esc(phLine)}</p>
            <p class="path-list-title path-gold-line">${esc(phLine)}</p>
            <p class="path-note">${esc(phLine)}</p>
            <a class="btn-outline path-cta" href="#/about?contact=1">${esc(pair(p, "ctaZh", "ctaEn", "", ""))}</a>`;
      }
      const sections = p.sections && p.sections.length ? p.sections : [
        { titleZh: "① 小节标题占位", titleEn: "① Section placeholder", bodyZh: phLine, bodyEn: phLine },
        { titleZh: "② 小节标题占位", titleEn: "② Section placeholder", items: [1, 2, 3, 4].map(() => ({ titleZh: "小标题占位", titleEn: "Subtitle placeholder", bodyZh: phLine, bodyEn: phLine })) },
      ];
      return `
            ${sections.map((sec) => `
            <div class="path-why-block">
              <h3 class="path-why-h">${esc(pair(sec, "titleZh", "titleEn", "", ""))}</h3>
              ${sec.items && sec.items.length ? `<div class="path-why-items">
                ${sec.items.map((item) => `<div class="path-why-item"><p class="path-why-item-title">${esc(pair(item, "titleZh", "titleEn", "小标题占位", "Subtitle placeholder"))}</p><p class="path-desc">${esc(pair(item, "bodyZh", "bodyEn", phLine, phLine))}</p></div>`).join("")}
              </div>` : `<p class="path-desc">${esc(pair(sec, "bodyZh", "bodyEn", phLine, phLine))}</p>`}
            </div>`).join("")}
            <p class="path-note path-why-note">${esc(phLine)}</p>`;
    }
    const pillars = (mode.pillars && mode.pillars.length) ? mode.pillars : [1, 2, 3, 4].map((n) => ({
      nameZh: `支柱标题占位 ${n}`, nameEn: `Pillar title placeholder ${n}`, subZh: "副标题占位", subEn: "Subtitle placeholder",
      items: [phItem, phItem, phItem],
    }));
    const pressItems = (press.items && press.items.length) ? press.items : [1, 2, 3].map(() => ({
      orgZh: "机构占位", orgEn: "Outlet placeholder", dateZh: "待补", dateEn: "TBD",
      titleZh: "标题占位", titleEn: "Headline placeholder", summaryZh: "摘要占位", summaryEn: "Summary placeholder",
    }));
    return `
      <div class="about-wrap">
        <h1 class="page-title center">${esc(pair(a, "titleZh", "titleEn", "我在做什么，以及我能帮你做什么", "What I'm doing, and what I can do for you"))}</h1>

        <div class="about-card about-intro-card">
          <div class="label">${esc(pair(a, "labelZh", "labelEn", "关于我", "About"))}</div>
          <h2 class="about-name">${esc(pair(a, "nameZh", "nameEn", "我是尹翔宇", "I'm Yin Xiangyu"))}</h2>
          <div class="empty">${ph}</div>
          <p class="muted">${esc(pair(a, "bodyNoteZh", "bodyNoteEn", "关于正文还没写，这里先留位置。", "About body is left as a placeholder."))}</p>
          <p class="about-follow">${esc(pair(a, "followZh", "followEn", "如果这些东西对你有用，就在下面的平台关注我——后面的事，我们一起看。", "If this is useful, follow along on the platforms below."))}</p>
        </div>

        <div class="about-card about-split" id="contact">
          <div class="about-split-inner">
            <div class="about-split-copy">
              <h2 class="contact-main-title">${esc(pair(contact, "titleZh", "titleEn", "认识一下，加我微信", "Say hi on WeChat"))}</h2>
              <p class="contact-public-desc">${esc(pair(contact, "descZh", "descEn", "共创、合作、聊天都欢迎，备注一下来意就好", "Co-build, collab, or just chat — say what brings you."))}</p>
              <div class="contact-details">
                <span class="contact-details-label">${esc(pair(contact, "labelZh", "labelEn", "联系方式", "Contact"))}</span>
                <div class="contact-details-main">${esc(contactMain)}</div>
                <span class="contact-details-hint">${esc(pair(contact, "hintZh", "hintEn", "邮箱 / 微信占位", "Email / WeChat placeholder"))}</span>
              </div>
              ${openContact ? "" : `<p class="contact-expand-wrap"><a class="btn-outline" href="#/about?contact=1">${esc(pair(contact, "expandZh", "expandEn", "展开联系", "Expand contact"))}</a></p>`}
            </div>
            <div class="about-split-qr">
              <div class="qr-frame" aria-hidden="true">
                <div class="qr-placeholder">${esc(pair(contact, "qrZh", "qrEn", "二维码占位", "QR placeholder"))}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="about-card about-split about-split-group">
          <div class="about-split-inner">
            <div class="about-split-copy">
              <p class="contact-kicker">${esc(pair(group, "kickerZh", "kickerEn", "进群", "Group"))}</p>
              <h2 class="contact-main-title contact-main-title-group">${esc(pair(group, "titleZh", "titleEn", "也可以直接进群聊", "Or join the group chat"))}</h2>
              <div class="contact-details">
                <div class="contact-details-main">${esc(groupValue || contactPh)}</div>
                <span class="contact-details-hint">${esc(pair(group, "hintZh", "hintEn", "群聊占位", "Group chat placeholder"))}</span>
              </div>
            </div>
            <div class="about-split-qr">
              <div class="qr-frame qr-frame-group" aria-hidden="true">
                <div class="qr-placeholder qr-placeholder-group">${esc(pair(group, "qrZh", "qrEn", "群二维码占位", "Group QR placeholder"))}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="services-divider" role="separator">
          <span class="services-divider-line" aria-hidden="true"></span>
          <span class="services-divider-text">${esc(pair(a, "pathsDividerZh", "pathsDividerEn", "我们可以怎么一起做", "How we might work together"))}</span>
          <span class="services-divider-line" aria-hidden="true"></span>
        </div>

        ${pathCards.map((p, i) => `
          <div class="about-card path-card path-card-${i + 1}">
            <div class="path-header">
              <span class="path-icon" aria-hidden="true">${esc(p.icon || "")}</span>
              <div class="path-header-text">
                ${pair(p, "labelZh", "labelEn", "", "") ? `<p class="path-label">${esc(pair(p, "labelZh", "labelEn", "", ""))}</p>` : ""}
                <h2 class="path-title">${esc(pair(p, "titleZh", "titleEn", "", ""))}</h2>
              </div>
            </div>
            ${renderPathBody(p)}
          </div>`).join("")}

        <div class="about-card mode-card">
          <p class="mode-label">${esc(pair(mode, "labelZh", "labelEn", "我的模式", "My model"))}</p>
          <h2 class="mode-title">${esc(pair(mode, "titleZh", "titleEn", "矩阵式独立产线模型", "Matrix of independent product lines"))}</h2>
          <p class="mode-sec-label">${esc(pair(mode, "defLabelZh", "defLabelEn", "一句话定义", "One-line definition"))}</p>
          <p class="mode-def">${esc(phLine)}</p>
          <p class="mode-sec-label mode-pillars-label">${esc(pair(mode, "pillarsLabelZh", "pillarsLabelEn", "四根支柱", "Four pillars"))}</p>
          <div class="mode-pillars">
            ${pillars.map((pillar) => `
              <div class="mode-pillar">
                <div class="mode-pillar-head">
                  <span class="mode-pillar-name">${esc(pair(pillar, "nameZh", "nameEn", "", ""))}</span>
                  <span class="mode-pillar-sub">${esc(pair(pillar, "subZh", "subEn", "副标题占位", "Subtitle placeholder"))}</span>
                </div>
                <ul class="mode-pillar-list">
                  ${(pillar.items && pillar.items.length ? pillar.items : [phItem, phItem, phItem]).map((item) => `<li>${esc(listPair(item, phItem, phItem))}</li>`).join("")}
                </ul>
              </div>`).join("")}
          </div>
          <div class="mode-note">
            <p class="mode-note-text"><span class="mode-note-label">${esc(pair(mode, "note1LabelZh", "note1LabelEn", "说明一：", "Note 1:"))}</span> ${esc(phLine)}</p>
          </div>
          <div class="mode-note">
            <p class="mode-note-text"><span class="mode-note-label">${esc(pair(mode, "note2LabelZh", "note2LabelEn", "说明二：", "Note 2:"))}</span> ${esc(phLine)}</p>
          </div>
        </div>

        <div class="about-card press-card">
          <p class="press-label">${esc(pair(press, "labelZh", "labelEn", "媒体报道", "Press"))}</p>
          <h2 class="press-title">${esc(pair(press, "titleZh", "titleEn", "报道区标题占位", "Press section title placeholder"))}</h2>
          <p class="press-intro">${esc(phLine)}</p>
          <div class="press-list">
            ${pressItems.map((item) => `
              <div class="press-item">
                <div class="press-meta">
                  <span class="press-org">${esc(pair(item, "orgZh", "orgEn", "机构占位", "Outlet placeholder"))}</span>
                  <span class="press-date">${esc(pair(item, "dateZh", "dateEn", "待补", "TBD"))}</span>
                </div>
                <p class="press-item-title">${esc(pair(item, "titleZh", "titleEn", "标题占位", "Headline placeholder"))}</p>
                <p class="press-item-summary">${esc(pair(item, "summaryZh", "summaryEn", "摘要占位", "Summary placeholder"))}</p>
                <div class="press-item-actions">
                  <a class="press-read" href="#/about">${esc(pair(press, "readZh", "readEn", "读原文 →", "Read original →"))}</a>
                  <span class="press-repost">${esc(pair(press, "repostZh", "repostEn", "转载占位", "Repost placeholder"))}</span>
                </div>
              </div>`).join("")}
          </div>
          <p class="press-foot">${esc(phLine)}</p>
        </div>
      </div>
    `;
  }

  function renderChangelog() {
    const d = DATA.changelog;
    return `
      <div class="page-hero center page-narrow-changelog">
        <div class="page-kicker">${d.intro.kicker}</div>
        <h1 class="page-title">📌 ${t(d.intro.titleZh, d.intro.titleEn)}</h1>
        <p class="page-sub">${t(d.intro.subtitleZh, d.intro.subtitleEn)}</p>
      </div>
      ${(d.entries || []).length ? d.entries.map((e) => `<div class="q-card" style="margin-bottom:12px"><div class="muted">${e.date}</div><h3>${t(e.titleZh, e.titleEn)}</h3></div>`).join("") : `<div class="changelog-empty-wrap"><div class="empty">${empty("generic")}</div></div>`}
    `;
  }

  function renderConsult() {
    const d = DATA.consult;
    return `
      <div class="page-hero">
        <div class="page-kicker">${d.intro.kicker}</div>
        <h1 class="page-title">${t(d.intro.titleZh, d.intro.titleEn)}</h1>
        <p class="page-sub">${t(d.intro.subtitleZh, d.intro.subtitleEn)}</p>
      </div>
      <div class="q-grid">
        ${(d.sections || []).map((s) => `<div class="q-card"><h3>${t(s.titleZh, s.titleEn)}</h3><p>${t(s.bodyZh, s.bodyEn)}</p></div>`).join("")}
      </div>
      <div class="empty">${empty("consult")}</div>
    `;
  }

  function renderApp() {
    const notes = localStorage.getItem(LS_NOTES) || "";
    return `
      <div class="page-hero">
        <div class="page-kicker">APP / NOTES</div>
        <h1 class="page-title">${t("本机笔记", "Local notes")}</h1>
        <p class="page-sub">${t("内容保存在本机浏览器，可导出为文本。", "Saved in this browser; export as text.")}</p>
      </div>
      <div class="notes-box">
        <textarea id="notes-area" placeholder="${t("在这里写笔记…", "Write notes here…")}">${notes.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</textarea>
        <div class="row-actions">
          <button class="btn-gold" id="notes-save">${t("保存到本机", "Save locally")}</button>
          <button class="btn-ghost" id="notes-export">${t("导出 .txt", "Export .txt")}</button>
          <button class="btn-ghost" id="notes-clear">${t("清空", "Clear")}</button>
        </div>
        <p class="muted" id="notes-status"></p>
      </div>
    `;
  }

  function renderFirsthand(id) {
    const d = DATA.firsthand;
    const entries = (d.entries || []).filter(Boolean);
    const entry = entries.find((e) => e.id === id);
    if (entry) {
      const body = t(entry.bodyZh || entry.body || "", entry.bodyEn || entry.bodyZh || entry.body || "");
      return `
      <div class="fh-wrap page-narrow-firsthand">
        <header class="fh-header">
          <h1 class="fh-title">${esc(t(entry.titleZh || entry.title || "", entry.titleEn || entry.titleZh || entry.title || ""))}</h1>
          <p class="fh-sub">${t(d.intro.subtitleZh, d.intro.subtitleEn)}</p>
        </header>
        ${body ? `<div class="about-card"><p>${esc(body)}</p></div>` : `<div class="empty">${empty("detail")}</div>`}
      </div>`;
    }
    const platforms = d.platforms || [];
    const platformBlocks = platforms.length
      ? platforms.map((p) => {
          const name = t(p.nameZh || "待补", p.nameEn || "TBD");
          const count = p.count != null ? p.count : 0;
          return `
        <section class="fh-platform">
          <div class="fh-platform-head">
            <h2><button type="button" class="fh-platform-btn" aria-expanded="true"><span aria-hidden="true" class="fh-caret">▾</span>${name}<span class="fh-platform-count">${count} ${t("条", "")}</span></button></h2>
            <button type="button" class="fh-hide-platform">${t("隐藏平台", "Hide")}</button>
          </div>
          <div class="fh-card-grid">
            <article class="fh-card-skel"><div class="empty">${empty("generic")}</div></article>
            <article class="fh-card-skel"><div class="empty">${empty("generic")}</div></article>
          </div>
        </section>`;
        }).join("")
      : `
        <section class="fh-platform">
          <div class="fh-platform-head">
            <h2><button type="button" class="fh-platform-btn" aria-expanded="true"><span aria-hidden="true" class="fh-caret">▾</span>${t("待补", "TBD")}<span class="fh-platform-count">0 ${t("条", "")}</span></button></h2>
            <button type="button" class="fh-hide-platform">${t("隐藏平台", "Hide")}</button>
          </div>
          <div class="fh-card-grid">
            <article class="fh-card-skel">
              <div class="fh-card-main">
                <div class="fh-card-body">
                  <span class="fh-card-tag">${t("待补", "TBD")}</span>
                  <h3 class="fh-card-title">${empty("generic")}</h3>
                  <p class="fh-card-desc">${t("条目还没填，这里先留卡片骨架。", "No entries yet — card skeleton placeholder.")}</p>
                  <p class="fh-card-meta">${t("待补", "TBD")}</p>
                </div>
                <div class="fh-card-actions">
                  <button type="button" class="fh-act-btn" disabled>${t("♡ 喜欢", "♡ Like")}</button>
                  <button type="button" class="fh-act-btn" disabled>${t("⊘ 不喜欢", "⊘ Pass")}</button>
                </div>
              </div>
              <div class="fh-card-side" aria-hidden="true">
                <button type="button" class="fh-side-btn" disabled>${t("看原文", "Open original")}</button>
                <button type="button" class="fh-side-btn" disabled>${t("复制正文", "Copy body")}</button>
              </div>
            </article>
            <article class="fh-card-skel">
              <div class="fh-card-main">
                <div class="fh-card-body">
                  <span class="fh-card-tag">${t("待补", "TBD")}</span>
                  <h3 class="fh-card-title">${empty("generic")}</h3>
                  <p class="fh-card-desc">${t("条目还没填，这里先留卡片骨架。", "No entries yet — card skeleton placeholder.")}</p>
                  <p class="fh-card-meta">${t("待补", "TBD")}</p>
                </div>
                <div class="fh-card-actions">
                  <button type="button" class="fh-act-btn" disabled>${t("♡ 喜欢", "♡ Like")}</button>
                  <button type="button" class="fh-act-btn" disabled>${t("⊘ 不喜欢", "⊘ Pass")}</button>
                </div>
              </div>
              <div class="fh-card-side" aria-hidden="true">
                <button type="button" class="fh-side-btn" disabled>${t("看原文", "Open original")}</button>
                <button type="button" class="fh-side-btn" disabled>${t("复制正文", "Copy body")}</button>
              </div>
            </article>
          </div>
        </section>`;
    return `
      <div class="fh-wrap page-narrow-firsthand">
        <header class="fh-header">
          <h1 class="fh-title">${t(d.intro.titleZh, d.intro.titleEn)}</h1>
          <p class="fh-sub">${t(d.intro.subtitleZh, d.intro.subtitleEn)}</p>
        </header>
        <div class="fh-toolbar">
          <label class="fh-history">${t("历史", "History")}
            <select aria-label="${t("历史", "History")}" disabled>
              <option value="">${t("待补", "TBD")}</option>
            </select>
          </label>
          <button type="button" class="fh-liked" aria-pressed="false">♥ ${t("我喜欢的", "Liked")} · 0</button>
          <input class="fh-search" type="search" placeholder="${t("搜索本期内容", "Search this issue")}" aria-label="${t("搜索本期内容", "Search this issue")}" disabled />
        </div>
        <p class="fh-count" aria-live="polite">${entries.length} ${t("条", "items")} · ${t("已读", "read")} 0</p>
        <details class="fh-details">
          <summary>${t("待补", "TBD")}</summary>
          <div class="fh-details-body">${t("分组说明还没填，这里先留收起条结构。", "Group note left empty — collapsed bar structure only.")}</div>
        </details>
        <div class="fh-groups">
          ${entries.length ? `<section class="fh-platform"><div class="fh-card-grid">${entries.map((item) => `
            <a class="fh-card-skel" href="#/firsthand/${esc(item.id || "")}">
              <div class="fh-card-main"><div class="fh-card-body">
                <span class="fh-card-tag">${esc(t(item.platformZh || item.platform || "待补", item.platformEn || item.platformZh || item.platform || "TBD"))}</span>
                <h3 class="fh-card-title">${esc(t(item.titleZh || item.title || "", item.titleEn || item.titleZh || item.title || ""))}</h3>
                <p class="fh-card-desc">${esc(t(item.summaryZh || item.summary || "", item.summaryEn || item.summaryZh || item.summary || ""))}</p>
                <p class="fh-card-meta">${esc(t(item.metaZh || item.meta || "", item.metaEn || item.metaZh || item.meta || ""))}</p>
              </div></div>
            </a>`).join("")}</div></section>` : platformBlocks}
        </div>
      </div>
    `;
  }

  function bindPageEvents(routeName) {
    document.querySelectorAll("[data-go]").forEach((btn) => {
      btn.addEventListener("click", () => { location.hash = btn.getAttribute("data-go"); });
    });
    document.querySelectorAll("[data-ptab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.projectTab = btn.getAttribute("data-ptab");
        route();
      });
    });
    if (routeName === "tech-tree") {
      $("#tree-reset")?.addEventListener("click", () => { localStorage.removeItem(LS_TREE); route(); });
      const form = $("#tree-create-form");
      const nameInput = form?.querySelector('input[name="name"]');
      const createBtn = form?.querySelector(".btn-create");
      const syncCreateBtn = () => { if (createBtn && nameInput) createBtn.disabled = !nameInput.value.trim(); };
      nameInput?.addEventListener("input", syncCreateBtn);
      syncCreateBtn();
      form?.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const fd = new FormData(form);
        const name = String(fd.get("name") || "").trim();
        const goal = String(fd.get("goal") || "").trim();
        if (!name) return;
        localStorage.setItem(LS_TREE, JSON.stringify({ projectName: name, projectGoal: goal, stages: {} }));
        route();
      });
      document.querySelectorAll(".stage").forEach((el) => {
        el.addEventListener("click", () => {
          const id = el.getAttribute("data-stage");
          const prog = treeProgress();
          if (!prog.projectName) return;
          prog.stages = prog.stages || {};
          prog.stages[id] = !prog.stages[id];
          localStorage.setItem(LS_TREE, JSON.stringify(prog));
          route();
        });
      });
    }
    if (["internet-map", "industry-top", "crowdfunding"].includes(routeName)) {
      const chips = [...document.querySelectorAll(".map-chip")];
      const select = (idx) => {
        if (!chips.length) return;
        const i = (idx + chips.length) % chips.length;
        chips.forEach((c, j) => c.classList.toggle("active", j === i));
        const name = document.querySelector(".map-pager-name");
        const count = document.querySelector(".map-pager-count");
        if (name) name.textContent = chips[i].textContent.trim();
        if (count) count.textContent = `${i + 1} / ${chips.length}`;
      };
      const current = () => Math.max(0, chips.findIndex((c) => c.classList.contains("active")));
      chips.forEach((c, i) => c.addEventListener("click", () => select(i)));
      document.querySelectorAll("[data-map-step]").forEach((b) => {
        b.addEventListener("click", () => select(current() + Number(b.getAttribute("data-map-step"))));
      });
    }
    if (routeName === "app") {
      $("#notes-save")?.addEventListener("click", () => {
        localStorage.setItem(LS_NOTES, $("#notes-area").value);
        $("#notes-status").textContent = t("已保存到本机浏览器。", "Saved in this browser.");
      });
      $("#notes-export")?.addEventListener("click", () => {
        const blob = new Blob([$("#notes-area").value], { type: "text/plain;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "local-notes.txt";
        a.click();
        URL.revokeObjectURL(a.href);
      });
      $("#notes-clear")?.addEventListener("click", () => {
        $("#notes-area").value = "";
        localStorage.removeItem(LS_NOTES);
        $("#notes-status").textContent = t("已清空。", "Cleared.");
      });
    }
    // fix17: contact scroll handled in route() after top reset
  }

  function route() {
    if (!state.ready) return;
    const { parts, query } = parseRoute();
    const head = parts[0] || "";
    let html = "";
    let name = head || "home";

    if (head === "blog" && !parts[1]) { location.replace("#/research-map"); return; }
    if (head === "method") { location.replace("#/research-map"); return; }
    if (head === "ledger" && !parts[1]) { location.replace("#/projects"); return; }
    if (head === "graveyard") { location.replace("#/projects?view=grave"); return; }

    if (!head) html = renderHome();
    else if (head === "research-map") html = renderResearchMap();
    else if (head === "blog" && parts[1]) { name = "blog-detail"; html = renderBlogDetail(parts[1]); }
    else if (head === "unfinished") html = renderUnfinished(parts[1]);
    else if (head === "research") html = renderResearchKey(parts[1]);
    else if (head === "projects") html = renderProjects(query);
    else if (head === "ledger" && parts[1] && parts[2]) { name = "ledger-file"; html = renderLedgerFile(parts[1], parts[2]); }
    else if (head === "ledger" && parts[1]) { name = "ledger-detail"; html = renderLedgerDetail(parts[1]); }
    else if (head === "tech-tree") html = renderTechTree();
    else if (head === "internet-map") html = renderMapLike("internet");
    else if (head === "industry-top") html = renderMapLike("industry");
    else if (head === "crowdfunding") html = renderMapLike("crowdfunding");
    else if (head === "about") html = renderAbout(query);
    else if (head === "changelog") html = renderChangelog();
    else if (head === "consult") html = renderConsult();
    else if (head === "app") html = renderApp();
    else if (head === "firsthand") html = renderFirsthand(parts[1]);
    else { location.replace("#/"); return; }

    $("#app").innerHTML = html;
    document.body.classList.toggle("is-home", !head);
    document.title = t(DATA.site.brand.nameZh, DATA.site.brand.nameEn) + " · " + (name || "home");
    renderChrome();
    bindPageEvents(name);
    const wantContact = name === "about" && query.contact === "1";
    if (wantContact) {
      // fix17: do not reset to top; land on #contact
      requestAnimationFrame(() => {
        const el = $("#contact");
        if (el) el.scrollIntoView({ behavior: "auto", block: "start" });
      });
    } else {
      window.scrollTo(0, 0);
    }
    requestAnimationFrame(() => {
      document.querySelectorAll(".reveal").forEach((n) => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) n.classList.add("in");
      });
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.12 });
      document.querySelectorAll(".reveal:not(.in)").forEach((n) => io.observe(n));
    });
  }


  function setupThemeToggle() {
    const btn = $("#theme-btn");
    if (!btn || btn.dataset.bound === "1") return;
    btn.dataset.bound = "1";
    const sync = () => {
      const light = document.documentElement.dataset.theme === "light";
      const moon = btn.querySelector(".theme-icon-moon");
      const sun = btn.querySelector(".theme-icon-sun");
      if (moon) moon.hidden = light;
      if (sun) sun.hidden = !light;
    };
    sync();
    btn.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      if (next === "light") document.documentElement.dataset.theme = "light";
      else delete document.documentElement.dataset.theme;
      try { localStorage.setItem("xingyu-theme", next); } catch {}
      sync();
    });
  }

  function setupLangMenu() {
    const btn = $("#lang-btn");
    if (!btn) return;
    const wrap = document.createElement("div");
    wrap.className = "lang-switch";
    btn.parentNode.insertBefore(wrap, btn);
    wrap.appendChild(btn);
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    const menu = document.createElement("ul");
    menu.className = "lang-menu";
    menu.id = "lang-menu";
    menu.setAttribute("role", "listbox");
    menu.hidden = true;
    menu.innerHTML = [
      { code: "zh", label: "中文" },
      { code: "en", label: "English" },
    ].map((o) => `<li role="option" data-lang="${o.code}"><button type="button" data-lang="${o.code}">${o.label}</button></li>`).join("");
    wrap.appendChild(menu);
    btn.setAttribute("aria-controls", "lang-menu");

    const syncSelected = () => {
      menu.querySelectorAll("[role=option]").forEach((li) => {
        li.setAttribute("aria-selected", li.dataset.lang === state.lang ? "true" : "false");
      });
    };
    const open = () => { syncSelected(); menu.hidden = false; btn.setAttribute("aria-expanded", "true"); };
    const close = () => { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); };
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (menu.hidden) open(); else close();
    });
    menu.addEventListener("click", (e) => {
      const choice = e.target.closest("[data-lang]");
      if (!choice) return;
      close();
      const lang = choice.dataset.lang;
      const onEnShell = location.pathname.includes("/en/");
      if (lang === "zh" && onEnShell) {
        localStorage.setItem(LS_LANG, "zh");
        location.href = "../" + (location.hash || "#/");
        return;
      }
      setLang(lang);
    });
    document.addEventListener("mousedown", (e) => { if (!wrap.contains(e.target)) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { close(); btn.focus(); } });
  }

  function wireChrome() {
    $("#menu-toggle")?.addEventListener("click", () => $("#nav-drawer").classList.toggle("open"));
    setupLangMenu();
    setupThemeToggle();
    $("#tech-btn")?.addEventListener("click", () => { location.hash = "#/tech-tree"; });
    $("#tech-btn-mobile")?.addEventListener("click", () => { location.hash = "#/tech-tree"; });
    $("#nav-drawer")?.addEventListener("click", (e) => {
      if (e.target.tagName === "A") $("#nav-drawer").classList.remove("open");
    });
  }

  function setupScrollHeader() {
    const bar = $(".topbar");
    if (!bar) return;
    const onScroll = () => {
      if (window.scrollY > 8) bar.classList.add("is-scrolled");
      else bar.classList.remove("is-scrolled");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    wireChrome();
    setupScrollHeader();
    boot().catch((err) => {
      $("#app").innerHTML = `<div class="empty">加载失败：${String(err)}</div>`;
      console.error(err);
    });
  });
})();
