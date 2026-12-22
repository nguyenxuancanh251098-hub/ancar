(function () {
  "use strict";

  const DRAFT_STORAGE_KEY = "ANCAR_B2B_V2_DRAFT";
  const BASKET_STORAGE_KEY = "ANCAR_B2B_V2_BASKET";
  const ADMIN_SESSION_KEY = "ANCAR_ADMIN_UNLOCKED";

  const KELVIN_INFO = {
    "3000": {
      barClass: "kelvin-bar-3000",
      title: "3000K — Ánh sáng vàng đậm phá sương",
      desc: "Khả năng bám đường và xuyên mưa bão, sương mù vượt trội. Rất được gara ưu tiên cho bi gầm (như Bi gầm S11 Turbo 3 chế độ màu) và bóng Osram 3200K đi tỉnh, đường đèo."
    },
    "4300": {
      barClass: "kelvin-bar-4300",
      title: "4300K — Ánh sáng vàng nắng trung tính",
      desc: "Cân bằng giữa độ sáng và độ bám mặt đường ướt, dịu mắt khi chạy đêm đường dài, có trên chế độ trung tính của Bi gầm S11 Turbo và Conpex 3 Màu."
    },
    "5000": {
      barClass: "kelvin-bar-5000",
      title: "5000K — Ánh sáng trắng cân bằng",
      desc: "Sáng rõ vật thể, hạn chế chói lóa khi trời mưa nhẹ. Tiêu biểu trên mẫu Đèn LED Conpex VX5 85W chip Sanan CSP."
    },
    "6000": {
      barClass: "kelvin-bar-6000",
      title: "6000K — Ánh sáng trắng ban ngày",
      desc: "Cho độ sáng sắc nét, thẩm mỹ hiện đại, tối ưu chạy phố và cao tốc trời khô. Có sẵn trên Conpex H15, Conpex K61, LED Đầu D và chế độ sáng trắng của Bi gầm S11 Turbo."
    }
  };

  const STATUS_META = {
    in_stock: { label: "Sẵn kho", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    contact: { label: "Liên hệ kho", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    out_of_stock: { label: "Tạm hết", cls: "bg-slate-100 text-slate-600 border-slate-200" }
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj || {}));
  }

  function loadSiteData() {
    const base = deepClone(window.SITE_DATA || { config: {}, categories: [], products: [] });
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.config && Array.isArray(parsed.products)) {
          return { data: parsed, isDraft: true };
        }
      }
    } catch (e) {}
    return { data: base, isDraft: false };
  }

  function loadSavedBasket() {
    try {
      const raw = localStorage.getItem(BASKET_STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (e) {}
    return [];
  }

  function saveBasket() {
    try {
      localStorage.setItem(BASKET_STORAGE_KEY, JSON.stringify(state.basket));
    } catch (e) {}
  }

  const initialLoad = loadSiteData();
  let siteData = initialLoad.data;
  let isLocalDraft = initialLoad.isDraft;

  function saveSiteData() {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(siteData));
      isLocalDraft = true;
      updateDraftBar();
    } catch (e) {
      showToast("Bộ nhớ trình duyệt đầy! Hãy bấm 'Tải file data.js' và dùng ảnh trong thư mục assets/products/.");
    }
  }

  const state = {
    activeCategory: "all",
    activeSubCategory: "all",
    searchQuery: "",
    statusFilter: "all",
    viewMode: "grid",
    basket: loadSavedBasket(),
    activeModalProductId: null,
    activeModalTab: "specs",
    activeModalImage: null,
    activeAdminTab: "products",
    adminSearch: "",
    adminCatFilter: "all"
  };

  let toastTimer = null;
  let vf3ModalLoaded = false;
  let heroCarouselRebuild = null;

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function cleanDigits(val) {
    return String(val || "").replace(/\D/g, "");
  }

  function searchKey(val) {
    return String(val || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/[^a-z0-9]/g, "");
  }

  function visibleProducts() {
    return (siteData.products || []).filter(p => p.visible !== false);
  }

  function getCatName(catId, subCatId) {
    const c = (siteData.categories || []).find(item => item.id === catId);
    if (!c) return catId;
    if (subCatId && Array.isArray(c.subcategories)) {
      const sub = c.subcategories.find(sc => sc.id === subCatId);
      if (sub) return `${c.name} · ${sub.name}`;
    }
    return c.name;
  }

  function getLightingSubcategories() {
    const lightCat = (siteData.categories || []).find(c => c.id === "den-tang-sang");
    return (lightCat && Array.isArray(lightCat.subcategories)) ? lightCat.subcategories : [];
  }

  function countByCat(catId) {
    const list = visibleProducts();
    if (catId === "all") return list.length;
    return list.filter(p => p.category === catId).length;
  }

  function countBySubCat(subCatId) {
    const list = visibleProducts().filter(p => p.category === "den-tang-sang");
    if (subCatId === "all") return list.length;
    return list.filter(p => p.subCategory === subCatId).length;
  }

  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove("opacity-0", "translate-y-2");
    toast.classList.add("opacity-100", "translate-y-0");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add("opacity-0", "translate-y-2");
      toast.classList.remove("opacity-100", "translate-y-0");
    }, 2800);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }

  function fallbackSvgDataUri(sku) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#0F172A"/><circle cx="200" cy="135" r="58" fill="#1E293B" stroke="#F97316" stroke-width="3"/><circle cx="200" cy="135" r="28" fill="#F97316" fill-opacity="0.25"/><text x="200" y="232" text-anchor="middle" fill="#E2E8F0" font-family="sans-serif" font-size="16" font-weight="700">${escapeHtml(sku || "ANCAR")}</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function updateDraftBar() {
    const bar = document.getElementById("draftNoticeBar");
    if (bar) bar.classList.toggle("hidden", !isLocalDraft);
  }

  function unlockAdminUI(openImmediately) {
    try { sessionStorage.setItem(ADMIN_SESSION_KEY, "1"); } catch (e) {}
    const btn = document.getElementById("openAdminBtn");
    if (btn) {
      btn.classList.remove("hidden");
      btn.classList.add("inline-flex");
    }
    if (openImmediately) {
      openAdminModal();
    }
  }

  function updateDynamicSeoSchema() {
    const el = document.getElementById("seoJsonLd");
    if (!el) return;
    const cfg = siteData.config || {};
    const baseUrl = window.location.href.split("?")[0].split("#")[0].replace(/index\.html$/i, "");
    const prods = visibleProducts();

    const graph = [
      {
        "@type": "AutoPartsStore",
        "name": `${cfg.brandName || "ANCAR"} — Kho Sỉ Đèn LED & Phụ Kiện Ô Tô B2B`,
        "url": baseUrl,
        "logo": baseUrl + "assets/brand/ancar-logo-hero.webp",
        "image": baseUrl + "assets/brand/ancar-logo-hero.webp",
        "description": "Cổng phân phối sỉ Đèn LED ô tô, Bi gầm LED, Đèn trợ sáng, Bóng Osram Đức, Còi Denso, Đồ chơi VinFast VF 3 và Phụ kiện lắp đặt cho đại lý & gara trên toàn quốc.",
        "areaServed": "VN",
        "email": cfg.email || "sales@ancar.vn",
        ...(cleanDigits(cfg.hotline).length >= 9 ? { "telephone": cfg.hotline } : {}),
        "address": {
          "@type": "PostalAddress",
          "streetAddress": cfg.warehouseAddress || "TP. Hồ Chí Minh",
          "addressLocality": "TP. Hồ Chí Minh",
          "addressCountry": "VN"
        }
      },
      {
        "@type": "ItemList",
        "name": "Danh mục sỉ Đèn LED ô tô & Đồ chơi VF 3 ANCAR",
        "numberOfItems": prods.length,
        "itemListElement": prods.map((p, i) => ({
          "@type": "ListItem",
          "position": i + 1,
          "url": `${baseUrl}?sp=${encodeURIComponent(p.sku)}`,
          "name": `${p.name} (${p.sku})`,
          "image": p.image && !p.image.startsWith("data:") ? (baseUrl + p.image) : undefined,
          "description": p.summary || p.name
        }))
      }
    ];

    try {
      const existing = JSON.parse(el.textContent);
      const faqNode = existing && Array.isArray(existing["@graph"])
        ? existing["@graph"].find(n => n["@type"] === "FAQPage")
        : null;
      if (faqNode) graph.push(faqNode);
    } catch (e) {}

    el.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2);
  }

  function buildSitemapXml(rawBaseUrl) {
    let base = String(rawBaseUrl || "").trim();
    if (!base) base = "https://ancar.vn/";
    if (!/^https?:\/\//i.test(base)) base = "https://" + base;
    base = base.replace(/index\.html$/i, "");
    if (!base.endsWith("/")) base += "/";

    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      { loc: base, priority: "1.0", changefreq: "weekly" },
      { loc: `${base}vf3-showroom.html`, priority: "0.9", changefreq: "monthly" }
    ];

    visibleProducts().forEach(p => {
      urls.push({
        loc: `${base}?sp=${encodeURIComponent(p.sku)}`,
        priority: "0.8",
        changefreq: "weekly"
      });
    });

    const xmlItems = urls.map(u => [
      "  <url>",
      `    <loc>${escapeHtml(u.loc)}</loc>`,
      `    <lastmod>${today}</lastmod>`,
      `    <changefreq>${u.changefreq}</changefreq>`,
      `    <priority>${u.priority}</priority>`,
      "  </url>"
    ].join("\n")).join("\n");

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlItems}\n</urlset>\n`;
  }

  function buildRobotsTxt(rawBaseUrl) {
    let base = String(rawBaseUrl || "").trim();
    if (!base) base = "https://ancar.vn/";
    if (!/^https?:\/\//i.test(base)) base = "https://" + base;
    base = base.replace(/index\.html$/i, "");
    if (!base.endsWith("/")) base += "/";

    return [
      "User-agent: *",
      "Allow: /",
      "Disallow: /*?admin=*",
      "",
      `Sitemap: ${base}sitemap.xml`,
      ""
    ].join("\n");
  }

  function applyConfig() {
    const cfg = siteData.config || {};
    document.querySelectorAll("[data-config]").forEach(el => {
      const k = el.getAttribute("data-config");
      if (cfg[k] && String(cfg[k]).trim() !== "") {
        el.textContent = cfg[k];
      } else if (k === "hotline" || k === "zaloPhone") {
        el.textContent = "Liên hệ nhận báo giá";
      }
    });
    document.title = `${cfg.brandName || "ANCAR"} — Cổng Sỉ Đèn LED, Bi Gầm & Phụ Kiện Ô Tô`;
    const yearEl = document.getElementById("currentYear");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    const zaloDigits = cleanDigits(cfg.zaloPhone);
    const phoneDigits = cleanDigits(cfg.hotline);
    const zaloLink = document.getElementById("zaloContactLink");
    const hotlineLink = document.getElementById("hotlineContactLink");
    const topHotlineLink = document.getElementById("topHotlineLink");
    const fabPhoneBtn = document.getElementById("fabPhoneBtn");
    const emailLink = document.getElementById("emailContactLink");

    if (zaloLink) {
      if (zaloDigits.length >= 9) {
        zaloLink.href = `https://zalo.me/${zaloDigits}`;
        zaloLink.target = "_blank";
        zaloLink.rel = "noopener";
      } else {
        zaloLink.href = "#bao-gia";
        zaloLink.removeAttribute("target");
      }
    }
    if (hotlineLink) hotlineLink.href = phoneDigits.length >= 9 ? `tel:${phoneDigits}` : "#bao-gia";
    if (topHotlineLink) topHotlineLink.href = phoneDigits.length >= 9 ? `tel:${phoneDigits}` : "#bao-gia";
    if (fabPhoneBtn) fabPhoneBtn.href = phoneDigits.length >= 9 ? `tel:${phoneDigits}` : "#bao-gia";
    if (emailLink && cfg.email && cfg.email.includes("@")) {
      emailLink.href = `mailto:${cfg.email}`;
    }
  }

  function renderHeroShortcuts() {
    const wrap = document.getElementById("heroShortcuts");
    if (!wrap) return;
    const cats = (siteData.categories || []).filter(c => c.id !== "all");
    wrap.innerHTML = cats.map(c => {
      const cnt = countByCat(c.id);
      const activeSubs = Array.isArray(c.subcategories)
        ? c.subcategories.filter(sc => countBySubCat(sc.id) > 0)
        : [];
      const hasSubs = activeSubs.length > 0;
      return `
        <div class="p-4 sm:p-5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/15 hover:border-amberbeam-500/60 backdrop-blur-sm transition flex flex-col justify-between">
          <div>
            <button type="button" data-shortcut-cat="${escapeHtml(c.id)}" class="w-full text-left group cursor-pointer">
              <div class="flex items-center justify-between mb-2">
                <span class="w-9 h-9 rounded-xl bg-amberbeam-600/20 text-amberbeam-400 flex items-center justify-center group-hover:bg-amberbeam-600 group-hover:text-white transition">
                  <i data-lucide="${escapeHtml(c.icon || "zap")}" class="w-4 h-4"></i>
                </span>
                <span class="text-xs font-mono px-2.5 py-0.5 rounded-full ${cnt > 0 ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30" : "bg-white/10 text-slate-300"}">${cnt} mã</span>
              </div>
              <div class="text-base font-extrabold text-white group-hover:text-amberbeam-300 transition">${escapeHtml(c.shortName)}</div>
              <div class="text-xs text-slate-300/90 mt-1 leading-relaxed">${escapeHtml(c.desc)}</div>
            </button>
            ${hasSubs ? `
              <div class="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-white/10">
                ${activeSubs.map(sc => `
                  <button type="button" data-shortcut-subcat="${escapeHtml(sc.id)}"
                    class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-amberbeam-600 text-[11px] font-semibold text-slate-200 hover:text-white border border-white/10 transition cursor-pointer">
                    ${escapeHtml(sc.name)}
                  </button>
                `).join("")}
              </div>
            ` : c.id === "do-choi-vf3" ? `
              <div class="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-white/10">
                <button type="button" data-open-vf3-showroom="1"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amberbeam-600 hover:bg-amberbeam-500 text-white text-xs font-bold shadow-sm transition cursor-pointer">
                  <i data-lucide="sparkles" class="w-3.5 h-3.5"></i>
                  <span>Mở Showroom Mô Phỏng VF 3</span>
                </button>
                <button type="button" data-shortcut-cat="do-choi-vf3"
                  class="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer">
                  <span>Xem 2 bộ mẫu</span>
                  <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            ` : `
              <div class="mt-3 pt-3 border-t border-white/10">
                <button type="button" data-shortcut-cat="${escapeHtml(c.id)}"
                  class="inline-flex items-center gap-1.5 text-xs font-semibold text-amberbeam-400 hover:text-amberbeam-300 transition cursor-pointer">
                  <span>Xem danh mục ${escapeHtml(c.shortName)}</span>
                  <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            `}
          </div>
        </div>
      `;
    }).join("");
  }

  function renderCategoryTabs() {
    const wrap = document.getElementById("categoryTabs");
    if (!wrap) return;
    wrap.innerHTML = (siteData.categories || []).map(c => {
      const active = state.activeCategory === c.id;
      const cnt = countByCat(c.id);
      return `
        <button type="button" role="tab" aria-selected="${active}" data-cat="${escapeHtml(c.id)}"
          class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
            active
              ? "bg-obsidian-900 text-white shadow-sm"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
          }">
          <span>${escapeHtml(c.shortName)}</span>
          <span class="px-1.5 py-0.5 rounded-md text-[11px] font-mono ${active ? "bg-amberbeam-600 text-white" : "bg-white text-slate-500"}">${cnt}</span>
        </button>
      `;
    }).join("");
    renderSubCategoryBar();
  }

  function renderSubCategoryBar() {
    const bar = document.getElementById("subCategoryBar");
    if (!bar) return;
    const showSubs = state.activeCategory === "all" || state.activeCategory === "den-tang-sang";
    bar.classList.toggle("hidden", !showSubs);
    if (!showSubs) return;

    const subs = getLightingSubcategories().filter(sc => countBySubCat(sc.id) > 0 || state.activeSubCategory === sc.id);
    bar.innerHTML = `
      <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1.5">Đèn tăng sáng:</span>
      <button type="button" data-subcat="all"
        class="px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
          state.activeSubCategory === "all" && state.activeCategory === "den-tang-sang"
            ? "bg-amberbeam-600 text-white"
            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
        }">Tất cả (${countBySubCat("all")})</button>
      ${subs.map(sc => {
        const active = state.activeCategory === "den-tang-sang" && state.activeSubCategory === sc.id;
        const cnt = countBySubCat(sc.id);
        return `
          <button type="button" data-subcat="${escapeHtml(sc.id)}"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
              active
                ? "bg-amberbeam-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-amber-50 hover:text-amberbeam-700"
            }">
            <span>${escapeHtml(sc.name)}</span>
            <span class="text-[10px] font-mono ${active ? "text-amber-100" : "text-slate-400"}">${cnt}</span>
          </button>
        `;
      }).join("")}
    `;
  }

  function getFilteredProducts() {
    const q = state.searchQuery.trim();
    return visibleProducts().filter(p => {
      if (state.activeCategory !== "all" && p.category !== state.activeCategory) return false;
      if (state.activeCategory === "den-tang-sang" && state.activeSubCategory !== "all" && p.subCategory !== state.activeSubCategory) return false;
      if (state.statusFilter === "in_stock" && p.status !== "in_stock") return false;
      if (state.statusFilter === "new" && !p.isNew) return false;
      if (q) {
        const hay = [
          p.sku, p.name, getCatName(p.category, p.subCategory), p.summary,
          ...(p.shortSpecs || []),
          ...(p.specs || []).map(s => `${s.label} ${s.value}`)
        ].join(" ");
        return searchKey(hay).includes(searchKey(q));
      }
      return true;
    });
  }

  function isInBasket(id) {
    return state.basket.some(item => item.id === id);
  }

  function toggleBasket(productId, qtyToAdd) {
    const prod = visibleProducts().find(p => p.id === productId);
    if (!prod) return;
    const existing = state.basket.find(i => i.id === productId);
    if (existing && !qtyToAdd) {
      state.basket = state.basket.filter(i => i.id !== productId);
      showToast(`Đã bỏ mã ${prod.sku} khỏi giỏ báo giá`);
    } else if (existing && qtyToAdd) {
      existing.qty += qtyToAdd;
      showToast(`Đã cập nhật ${prod.sku} (${existing.qty} ${prod.unit || "Cặp"})`);
    } else {
      state.basket.push({ id: prod.id, sku: prod.sku, name: prod.name, unit: prod.unit || "Cặp", image: prod.image, qty: qtyToAdd || 1 });
      showToast(`Đã thêm ${prod.sku} vào giỏ báo giá`);
    }
    saveBasket();
    renderCatalog();
    renderBasketUI();
  }

  function renderCatalog() {
    const container = document.getElementById("catalogContainer");
    const counter = document.getElementById("resultCounter");
    const gridBtn = document.getElementById("viewGridBtn");
    const listBtn = document.getElementById("viewListBtn");
    if (!container) return;

    if (gridBtn && listBtn) {
      gridBtn.className = `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${state.viewMode === "grid" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`;
      listBtn.className = `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${state.viewMode === "list" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`;
    }

    const vf3Banner = document.getElementById("vf3PromoBanner");
    if (vf3Banner) {
      const showVf3 = state.activeCategory === "do-choi-vf3";
      vf3Banner.classList.toggle("hidden", !showVf3);
      if (showVf3 && !vf3Banner.dataset.mounted) {
        vf3Banner.dataset.mounted = "1";
        vf3Banner.innerHTML = `
          <div class="rounded-2xl bg-obsidian-950 text-white border border-amberbeam-500/35 shadow-xl overflow-hidden">
            <div class="px-5 py-3.5 bg-obsidian-900 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2.5">
                <span class="px-2 py-0.5 rounded bg-amberbeam-600 text-white text-[11px] font-bold">VF 3 LIVE STUDIO</span>
                <span class="text-xs sm:text-sm font-bold text-white">Tùy chỉnh màu xe &amp; Ghép trực tiếp 30 Ca-lăng + 20 Đèn hậu</span>
              </div>
              <button type="button" data-open-vf3-showroom="1"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-amberbeam-300 transition cursor-pointer">
                <i data-lucide="maximize-2" class="w-3.5 h-3.5"></i>
                <span>Mở toàn màn hình</span>
              </button>
            </div>
            <iframe id="vf3InlineFrame" src="vf3-showroom.html" loading="lazy" title="Showroom Tương Tác VinFast VF 3" class="w-full border-0 bg-[#090d16]" style="height: 1180px;"></iframe>
          </div>
        `;
      }
    }

    const list = getFilteredProducts();
    if (counter) {
      counter.innerHTML = `Hiển thị <strong class="text-slate-900">${list.length}</strong> sản phẩm`;
    }

    if (list.length === 0) {
      container.innerHTML = `
        <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <div class="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <i data-lucide="search-x" class="w-6 h-6"></i>
          </div>
          <h3 class="text-base font-bold text-slate-900 mb-1">Không tìm thấy mã sản phẩm phù hợp</h3>
          <p class="text-sm text-slate-500 mb-4">Thử xóa từ khóa tìm kiếm hoặc chuyển về tab "Tất cả" để xem toàn bộ kho sẵn hàng.</p>
          <button type="button" id="resetFiltersBtn" class="px-4 py-2 rounded-xl bg-obsidian-900 text-white text-xs font-semibold hover:bg-obsidian-800 transition cursor-pointer">
            Xem tất cả sản phẩm
          </button>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    if (state.viewMode === "list") {
      container.innerHTML = `
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th class="px-4 py-3">Sản phẩm</th>
                  <th class="px-4 py-3">Mã SKU</th>
                  <th class="px-4 py-3">Thông số nổi bật</th>
                  <th class="px-4 py-3">Trạng thái</th>
                  <th class="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${list.map(p => {
                  const st = STATUS_META[p.status] || STATUS_META.in_stock;
                  const inB = isInBasket(p.id);
                  const imgSrc = p.image || fallbackSvgDataUri(p.sku);
                  return `
                    <tr class="hover:bg-slate-50/80 transition">
                      <td class="px-4 py-3">
                        <div class="flex items-center gap-3 min-w-[200px]">
                          <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async" class="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0 cursor-pointer" data-open-modal="${escapeHtml(p.id)}" />
                          <div>
                            <div class="font-bold text-slate-900 cursor-pointer hover:text-amberbeam-600" data-open-modal="${escapeHtml(p.id)}">${escapeHtml(p.name)}</div>
                            <div class="text-xs text-slate-500">${escapeHtml(getCatName(p.category, p.subCategory))} · ĐVT: ${escapeHtml(p.unit || "Cặp")}</div>
                          </div>
                        </div>
                      </td>
                      <td class="px-4 py-3">
                        <span class="px-2 py-1 rounded bg-slate-100 text-slate-800 font-mono text-xs font-bold">${escapeHtml(p.sku)}</span>
                      </td>
                      <td class="px-4 py-3">
                        <div class="flex flex-wrap gap-1 max-w-xs">
                          ${(p.shortSpecs || []).map(sp => `<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-medium">${escapeHtml(sp)}</span>`).join("")}
                        </div>
                      </td>
                      <td class="px-4 py-3">
                        <span class="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${st.cls}">${st.label}</span>
                      </td>
                      <td class="px-4 py-3 text-right whitespace-nowrap">
                        <button type="button" data-open-modal="${escapeHtml(p.id)}" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold mr-1.5 transition cursor-pointer">Chi tiết</button>
                        <button type="button" data-toggle-basket="${escapeHtml(p.id)}" class="px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${inB ? "bg-emerald-600 text-white" : "bg-amberbeam-600 hover:bg-amberbeam-500 text-white"}">
                          ${inB ? "Đã chọn ✓" : "+ Báo giá"}
                        </button>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          ${list.map(p => {
            const st = STATUS_META[p.status] || STATUS_META.in_stock;
            const inB = isInBasket(p.id);
            const imgSrc = p.image || fallbackSvgDataUri(p.sku);
            return `
              <article class="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-lg hover:border-amberbeam-400/60 transition-all duration-200 flex flex-col overflow-hidden group">
                <div class="relative aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer" data-open-modal="${escapeHtml(p.id)}">
                  <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <div class="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span class="px-2 py-0.5 rounded-md text-[11px] font-semibold border backdrop-blur-sm bg-white/95 ${st.cls}">${st.label}</span>
                    ${p.isNew ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amberbeam-600 text-white shadow-sm">Mới</span>` : ""}
                  </div>
                  <div class="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-obsidian-950/80 text-white font-mono text-[11px] font-bold backdrop-blur-sm">
                    ${escapeHtml(p.sku)}
                  </div>
                </div>

                <div class="p-4 flex-1 flex flex-col">
                  <div class="text-[11px] font-semibold text-amberbeam-600 uppercase tracking-wide mb-1">${escapeHtml(getCatName(p.category, p.subCategory))}</div>
                  <h3 class="text-base font-extrabold text-slate-900 leading-snug mb-2 cursor-pointer hover:text-amberbeam-600 transition" data-open-modal="${escapeHtml(p.id)}">
                    ${escapeHtml(p.name)}
                  </h3>

                  <div class="flex flex-wrap gap-1.5 mb-3">
                    ${(p.shortSpecs || []).slice(0, 4).map(sp => `
                      <span class="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-medium">${escapeHtml(sp)}</span>
                    `).join("")}
                  </div>

                  <p class="text-xs text-slate-500 line-clamp-2 mb-4 flex-1">${escapeHtml(p.summary)}</p>

                  ${p.hasVf3Showroom ? `
                    <button type="button" data-open-vf3-showroom="1"
                      class="w-full mb-2 py-2 px-3 rounded-xl bg-obsidian-900 hover:bg-obsidian-800 text-amberbeam-400 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer">
                      <i data-lucide="sparkles" class="w-3.5 h-3.5"></i>
                      <span>Thử mẫu trên Showroom VF 3</span>
                    </button>
                  ` : ""}
                  <div class="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button type="button" data-open-modal="${escapeHtml(p.id)}"
                      class="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition cursor-pointer">
                      Thông số
                    </button>
                    <button type="button" data-toggle-basket="${escapeHtml(p.id)}"
                      class="flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        inB
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                          : "bg-amberbeam-600 hover:bg-amberbeam-500 text-white shadow-sm"
                      }">
                      ${inB ? "Đã chọn ✓" : "+ Báo giá"}
                    </button>
                  </div>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      `;
    }
    if (window.lucide) lucide.createIcons();
  }

  function renderPolicies() {
    const grid = document.getElementById("policyGrid");
    if (!grid) return;
    grid.innerHTML = (siteData.policies || []).map(pol => `
      <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200/90 hover:border-amberbeam-400/60 transition flex flex-col">
        <div class="flex items-center justify-between mb-4">
          <div class="w-10 h-10 rounded-xl bg-obsidian-900 text-amberbeam-400 flex items-center justify-center">
            <i data-lucide="${escapeHtml(pol.icon || "check-circle")}" class="w-5 h-5"></i>
          </div>
          <span class="font-mono text-2xl font-extrabold text-slate-200">${escapeHtml(pol.num)}</span>
        </div>
        <h3 class="text-base font-bold text-slate-900 mb-2">${escapeHtml(pol.title)}</h3>
        <p class="text-sm text-slate-600 leading-relaxed">${escapeHtml(pol.desc)}</p>
      </div>
    `).join("");
  }

  function renderTechRefs() {
    const grid = document.getElementById("techGrid");
    if (!grid) return;
    grid.innerHTML = (siteData.techReference || []).map(t => `
      <div class="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col justify-between gap-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-bold text-slate-900">${escapeHtml(t.group)}</h3>
          <span class="px-2.5 py-1 rounded-lg bg-amber-50 text-amberbeam-700 border border-amber-200/80 font-mono text-xs font-bold">${escapeHtml(t.code)}</span>
        </div>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${escapeHtml(t.note)}</p>
      </div>
    `).join("");
  }

  function openProductModal(productId) {
    const prod = visibleProducts().find(p => p.id === productId);
    if (!prod) return;
    state.activeModalProductId = prod.id;
    state.activeModalTab = "specs";
    const gallery = (prod.gallery && prod.gallery.length) ? prod.gallery : (prod.image ? [prod.image] : [fallbackSvgDataUri(prod.sku)]);
    state.activeModalImage = gallery[0];

    document.getElementById("modalSku").textContent = prod.sku;
    document.getElementById("modalCategory").textContent = getCatName(prod.category, prod.subCategory);
    renderModalBody(prod, gallery);

    const modal = document.getElementById("productModal");
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    if (window.lucide) lucide.createIcons();
  }

  function renderModalBody(prod, gallery) {
    const body = document.getElementById("modalBody");
    const st = STATUS_META[prod.status] || STATUS_META.in_stock;
    const inB = isInBasket(prod.id);

    let tabContent = "";
    if (state.activeModalTab === "specs") {
      const featuresHtml = (prod.features && prod.features.length) ? `
        <div class="mb-4 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80">
          <div class="text-xs font-extrabold text-slate-900 uppercase tracking-wide mb-2">Tính năng nổi bật</div>
          <ul class="space-y-1.5 text-xs sm:text-sm text-slate-700">
            ${prod.features.map(f => `<li class="flex items-start gap-2"><span class="w-1.5 h-1.5 rounded-full bg-amberbeam-600 mt-1.5 shrink-0"></span><span>${escapeHtml(f)}</span></li>`).join("")}
          </ul>
        </div>
      ` : "";
      tabContent = `
        ${featuresHtml}
        <div class="border border-slate-200 rounded-xl overflow-hidden text-xs sm:text-sm">
          <table class="w-full">
            <tbody class="divide-y divide-slate-100">
              ${(prod.specs || []).map(s => `
                <tr class="odd:bg-slate-50/70">
                  <td class="px-3.5 py-2.5 font-semibold text-slate-600 w-2/5">${escapeHtml(s.label)}</td>
                  <td class="px-3.5 py-2.5 text-slate-900 font-medium">${escapeHtml(s.value)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (state.activeModalTab === "install") {
      tabContent = `
        <ul class="space-y-2.5 text-xs sm:text-sm text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-200">
          ${(prod.installNotes || ["Liên hệ kỹ thuật kho để được hỗ trợ chi tiết theo đời xe."]).map(n => `
            <li class="flex items-start gap-2.5">
              <span class="w-1.5 h-1.5 rounded-full bg-amberbeam-500 mt-2 shrink-0"></span>
              <span>${escapeHtml(n)}</span>
            </li>
          `).join("")}
        </ul>
      `;
    } else {
      tabContent = `
        <ul class="space-y-2.5 text-xs sm:text-sm text-slate-700 bg-emerald-50/60 p-4 rounded-xl border border-emerald-200/80">
          ${(prod.warrantyNotes || ["Bảo hành theo chính sách đại lý ANCAR."]).map(n => `
            <li class="flex items-start gap-2.5">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0"></span>
              <span>${escapeHtml(n)}</span>
            </li>
          `).join("")}
        </ul>
      `;
    }

    body.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div class="md:col-span-5 space-y-3">
          <div class="aspect-square rounded-xl bg-slate-100 border border-slate-200 overflow-hidden">
            <img src="${escapeHtml(state.activeModalImage)}" alt="${escapeHtml(prod.name)}" class="w-full h-full object-cover" />
          </div>
          ${gallery.length > 1 ? `
            <div class="grid grid-cols-6 gap-1.5">
              ${gallery.map(img => `
                <button type="button" data-modal-thumb="${escapeHtml(img)}"
                  class="aspect-square rounded-lg overflow-hidden border-2 transition cursor-pointer ${img === state.activeModalImage ? "border-amberbeam-600 ring-2 ring-amberbeam-500/30" : "border-slate-200 opacity-75 hover:opacity-100"}">
                  <img src="${escapeHtml(img)}" alt="Ảnh phụ" loading="lazy" class="w-full h-full object-cover" />
                </button>
              `).join("")}
            </div>
          ` : ""}
        </div>

        <div class="md:col-span-7 flex flex-col">
          <div class="flex flex-wrap items-center gap-2 mb-2">
            <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold border ${st.cls}">${st.label}</span>
            <span class="text-xs text-slate-500">Đơn vị tính: <strong class="text-slate-700">${escapeHtml(prod.unit || "Cặp")}</strong></span>
          </div>
          <h2 id="modalTitle" class="text-xl sm:text-2xl font-extrabold text-slate-900 mb-2">${escapeHtml(prod.name)}</h2>
          <p class="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">${escapeHtml(prod.summary)}</p>

          <div class="flex gap-1.5 border-b border-slate-200 mb-4">
            <button type="button" data-modal-tab="specs" class="px-3 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${state.activeModalTab === "specs" ? "border-amberbeam-600 text-amberbeam-600" : "border-transparent text-slate-500 hover:text-slate-800"}">Thông số kỹ thuật</button>
            <button type="button" data-modal-tab="install" class="px-3 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${state.activeModalTab === "install" ? "border-amberbeam-600 text-amberbeam-600" : "border-transparent text-slate-500 hover:text-slate-800"}">Lưu ý lắp đặt</button>
            <button type="button" data-modal-tab="warranty" class="px-3 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${state.activeModalTab === "warranty" ? "border-amberbeam-600 text-amberbeam-600" : "border-transparent text-slate-500 hover:text-slate-800"}">Bảo hành</button>
          </div>

          <div class="mb-5">${tabContent}</div>

          <div class="mt-auto pt-4 border-t border-slate-100 space-y-2.5">
            <div class="flex items-center justify-between text-[11px] text-slate-500">
              <span>Chọn nhanh bậc số lượng sỉ:</span>
              <div class="inline-flex gap-1.5">
                <button type="button" data-modal-preset-qty="2" class="px-2 py-0.5 rounded bg-slate-100 hover:bg-amber-100 text-slate-700 font-bold cursor-pointer">2 (Test mẫu)</button>
                <button type="button" data-modal-preset-qty="5" class="px-2 py-0.5 rounded bg-slate-100 hover:bg-amber-100 text-slate-700 font-bold cursor-pointer">5 (Gara)</button>
                <button type="button" data-modal-preset-qty="10" class="px-2 py-0.5 rounded bg-slate-100 hover:bg-amber-100 text-slate-700 font-bold cursor-pointer">10</button>
                <button type="button" data-modal-preset-qty="20" class="px-2 py-0.5 rounded bg-slate-100 hover:bg-amber-100 text-slate-700 font-bold cursor-pointer">20 (Đại lý)</button>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2.5">
              <div class="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                <button type="button" id="modalQtyMinus" class="w-9 h-10 text-slate-700 hover:bg-slate-200 font-bold cursor-pointer">−</button>
                <input type="number" id="modalQtyInput" value="5" min="1" max="999" class="w-12 h-10 text-center text-sm font-bold bg-white border-x border-slate-200 focus:outline-none" />
                <button type="button" id="modalQtyPlus" class="w-9 h-10 text-slate-700 hover:bg-slate-200 font-bold cursor-pointer">+</button>
              </div>
              <button type="button" id="modalAddBasketBtn"
                class="flex-1 py-2.5 px-4 rounded-xl bg-amberbeam-600 hover:bg-amberbeam-500 text-white font-semibold text-sm shadow-md shadow-amberbeam-600/20 transition cursor-pointer">
                ${inB ? "Cộng thêm vào giỏ" : "+ Thêm vào giỏ báo giá"}
              </button>
              <button type="button" id="modalShareProdBtn" title="Sao chép link trực tiếp sản phẩm này để gửi cho khách"
                class="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer">
                <i data-lucide="share-2" class="w-3.5 h-3.5"></i>
                <span>Link SP</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function closeProductModal() {
    document.getElementById("productModal").classList.add("hidden");
    document.body.style.overflow = "";
  }

  function renderBasketUI() {
    const totalSkus = state.basket.length;
    const totalQty = state.basket.reduce((sum, i) => sum + (Number(i.qty) || 1), 0);

    ["headerBasketCount", "fabBasketCount", "drawerBasketCount", "formBasketCount"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = totalSkus;
    });

    const skuTotalEl = document.getElementById("drawerSkuTotal");
    const qtyTotalEl = document.getElementById("drawerQtyTotal");
    if (skuTotalEl) skuTotalEl.textContent = totalSkus;
    if (qtyTotalEl) qtyTotalEl.textContent = totalQty;

    const drawerBody = document.getElementById("drawerBody");
    if (drawerBody) {
      if (totalSkus === 0) {
        drawerBody.innerHTML = `
          <div class="text-center py-12 px-4">
            <div class="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <i data-lucide="clipboard-list" class="w-7 h-7"></i>
            </div>
            <p class="text-sm font-bold text-slate-800 mb-1">Giỏ báo giá đang trống</p>
            <p class="text-xs text-slate-500">Bấm nút "+ Báo giá" trên các mã đèn cần nhập để tổng hợp danh sách gửi Zalo.</p>
          </div>
        `;
      } else {
        drawerBody.innerHTML = state.basket.map(item => `
          <div class="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <img src="${escapeHtml(item.image || fallbackSvgDataUri(item.sku))}" alt="${escapeHtml(item.name)}" class="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0" />
            <div class="min-w-0 flex-1">
              <div class="text-[11px] font-mono font-bold text-amberbeam-600">${escapeHtml(item.sku)}</div>
              <div class="text-xs font-bold text-slate-900 truncate">${escapeHtml(item.name)}</div>
              <div class="flex items-center gap-2 mt-2">
                <div class="inline-flex items-center border border-slate-200 rounded-lg bg-white">
                  <button type="button" data-qty-dec="${escapeHtml(item.id)}" class="w-7 h-7 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">−</button>
                  <span class="w-8 text-center text-xs font-bold text-slate-900">${item.qty}</span>
                  <button type="button" data-qty-inc="${escapeHtml(item.id)}" class="w-7 h-7 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">+</button>
                </div>
                <span class="text-[11px] text-slate-500">${escapeHtml(item.unit)}</span>
                <button type="button" data-remove-basket="${escapeHtml(item.id)}" class="ml-auto text-xs text-red-500 hover:text-red-700 font-semibold cursor-pointer">Xóa</button>
              </div>
            </div>
          </div>
        `).join("");
      }
    }

    const formList = document.getElementById("formBasketList");
    if (formList) {
      if (totalSkus === 0) {
        formList.textContent = 'Chưa chọn mã nào — bạn có thể bấm "+ Báo giá" ở danh mục trên hoặc ghi chú trực tiếp bên dưới.';
      } else {
        formList.innerHTML = `
          <div class="flex flex-wrap gap-1.5">
            ${state.basket.map(i => `
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amberbeam-700 border border-amber-200 font-semibold text-xs">
                <span class="font-mono">${escapeHtml(i.sku)}</span>
                <span>× ${i.qty} ${escapeHtml(i.unit)}</span>
              </span>
            `).join("")}
          </div>
        `;
      }
    }
    if (window.lucide) lucide.createIcons();
  }

  function buildQuoteText(includeForm) {
    const cfg = siteData.config || {};
    const lines = [`YÊU CẦU BÁO GIÁ SỈ — ${cfg.brandName || "ANCAR"} (${cfg.domain || "ancar.vn"})`];
    if (includeForm) {
      const shop = document.getElementById("shopName").value.trim();
      const contact = document.getElementById("contactName").value.trim();
      const phone = document.getElementById("phoneZalo").value.trim();
      const prov = document.getElementById("province").value.trim();
      const btype = document.getElementById("businessType").value;
      const note = document.getElementById("noteInput").value.trim();
      if (shop) lines.push(`• Gara/Cửa hàng: ${shop}`);
      if (contact) lines.push(`• Người liên hệ: ${contact}`);
      if (phone) lines.push(`• SĐT/Zalo: ${phone}`);
      if (prov) lines.push(`• Khu vực: ${prov}`);
      if (btype) lines.push(`• Mô hình: ${btype}`);
      if (note) lines.push(`• Ghi chú: ${note}`);
    }
    lines.push("");
    lines.push("DANH SÁCH MÃ CẦN BÁO GIÁ:");
    if (state.basket.length === 0) {
      lines.push("- (Chưa chọn mã cụ thể — xin gửi bảng giá sỉ tổng hợp)");
    } else {
      state.basket.forEach((item, idx) => {
        lines.push(`${idx + 1}. [${item.sku}] ${item.name} — SL: ${item.qty} ${item.unit}`);
      });
    }
    return lines.join("\n");
  }

  function openDrawer() {
    document.getElementById("basketDrawer").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeDrawer() {
    document.getElementById("basketDrawer").classList.add("hidden");
    document.body.style.overflow = "";
  }

  // Admin Modal Logic (Full CRUD)
  function openAdminModal() {
    renderAdminProducts();
    fillBrandForm();
    switchAdminTab("products");
    document.getElementById("adminModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    if (window.lucide) lucide.createIcons();
  }

  function closeAdminModal() {
    document.getElementById("adminModal").classList.add("hidden");
    document.body.style.overflow = "";
  }

  function renderAdminProducts() {
    const tbody = document.getElementById("adminProductsTbody");
    const countEl = document.getElementById("adminProdCount");
    const allProds = siteData.products || [];
    if (countEl) countEl.textContent = allProds.length;
    if (!tbody) return;

    const q = searchKey(state.adminSearch);
    const catF = state.adminCatFilter;

    const rows = allProds
      .map((p, idx) => ({ p, idx }))
      .filter(({ p }) => {
        if (catF !== "all" && p.category !== catF) return false;
        if (q && !searchKey(`${p.sku} ${p.name}`).includes(q)) return false;
        return true;
      });

    tbody.innerHTML = rows.map(({ p, idx }) => {
      const imgSrc = p.image || fallbackSvgDataUri(p.sku);
      return `
        <tr class="hover:bg-slate-50 ${p.visible === false ? "opacity-60 bg-slate-50/60" : ""}">
          <td class="px-3 py-2">
            <img src="${escapeHtml(imgSrc)}" alt="" class="w-11 h-9 rounded object-cover border border-slate-200" />
          </td>
          <td class="px-3 py-2 font-mono font-bold text-slate-800">${escapeHtml(p.sku)}</td>
          <td class="px-3 py-2 font-semibold text-slate-900 max-w-[230px] truncate" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</td>
          <td class="px-3 py-2 text-slate-500">${escapeHtml(getCatName(p.category, p.subCategory))}</td>
          <td class="px-3 py-2">
            <select data-admin-status="${escapeHtml(p.id)}" class="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs">
              <option value="in_stock" ${p.status === "in_stock" ? "selected" : ""}>Sẵn kho</option>
              <option value="contact" ${p.status === "contact" ? "selected" : ""}>Liên hệ kho</option>
              <option value="out_of_stock" ${p.status === "out_of_stock" ? "selected" : ""}>Tạm hết</option>
            </select>
          </td>
          <td class="px-3 py-2 text-center">
            <button type="button" data-admin-vis="${escapeHtml(p.id)}"
              class="px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${p.visible !== false ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}">
              ${p.visible !== false ? "Đang hiện" : "Đang ẩn"}
            </button>
          </td>
          <td class="px-3 py-2 text-right whitespace-nowrap space-x-1">
            <button type="button" data-admin-up="${idx}" class="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer" title="Đưa lên" ${idx === 0 ? "disabled" : ""}>↑</button>
            <button type="button" data-admin-down="${idx}" class="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer" title="Đưa xuống" ${idx === allProds.length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" data-admin-edit="${escapeHtml(p.id)}" class="px-2.5 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold cursor-pointer">Sửa</button>
            <button type="button" data-admin-del="${escapeHtml(p.id)}" class="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-600 font-semibold cursor-pointer">Xóa</button>
          </td>
        </tr>
      `;
    }).join("");
  }

  function openProdEditor(productId) {
    const form = document.getElementById("prodEditorForm");
    const existing = productId ? (siteData.products || []).find(p => p.id === productId) : null;
    document.getElementById("prodEditorHeading").textContent = existing ? `Chỉnh sửa mã: ${existing.sku}` : "Thêm mã sản phẩm mới";
    document.getElementById("editProdId").value = existing ? existing.id : "";
    document.getElementById("editProdSku").value = existing ? existing.sku : "";
    document.getElementById("editProdName").value = existing ? existing.name : "";
    document.getElementById("editProdCat").value = existing ? existing.category : "den-tang-sang";
    document.getElementById("editProdSubCat").value = existing && existing.subCategory ? existing.subCategory : "bong-led";
    document.getElementById("editSubCatWrap").classList.toggle("hidden", (existing ? existing.category : "den-tang-sang") !== "den-tang-sang");
    document.getElementById("editProdUnit").value = existing ? (existing.unit || "Cặp") : "Cặp";
    document.getElementById("editProdStatus").value = existing ? (existing.status || "in_stock") : "in_stock";
    document.getElementById("editProdImage").value = existing ? (existing.image || "") : "";
    document.getElementById("editProdImageFile").value = "";
    document.getElementById("editProdIsNew").checked = existing ? !!existing.isNew : true;
    document.getElementById("editProdVisible").checked = existing ? existing.visible !== false : true;
    document.getElementById("editProdShortSpecs").value = existing ? (existing.shortSpecs || []).join(", ") : "";
    document.getElementById("editProdSummary").value = existing ? (existing.summary || "") : "";
    document.getElementById("editProdFeatures").value = existing ? (existing.features || []).join("\n") : "";
    document.getElementById("editProdSpecsLines").value = existing
      ? (existing.specs || []).map(s => `${s.label}: ${s.value}`).join("\n")
      : "Thương hiệu: ANCAR\nĐiện áp: 12V\nGiá sỉ: Liên hệ ANCAR";
    document.getElementById("editProdInstall").value = existing ? (existing.installNotes || []).join("\n") : "";
    document.getElementById("editProdWarranty").value = existing ? (existing.warrantyNotes || []).join("\n") : "";

    form.classList.remove("hidden");
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function closeProdEditor() {
    document.getElementById("prodEditorForm").classList.add("hidden");
  }

  function compressUploadedImage(file, cb) {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 720;
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        cb(canvas.toDataURL("image/webp", 0.80));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function fillBrandForm() {
    const cfg = siteData.config || {};
    document.getElementById("cfgBrandName").value = cfg.brandName || "";
    document.getElementById("cfgDomain").value = cfg.domain || "ancar.vn";
    document.getElementById("cfgZalo").value = cfg.zaloPhone || "";
    document.getElementById("cfgHotline").value = cfg.hotline || "";
    document.getElementById("cfgEmail").value = cfg.email || "";
    document.getElementById("cfgHours").value = cfg.workingHours || "";
    document.getElementById("cfgAddress").value = cfg.warehouseAddress || "";
    document.getElementById("cfgShipping").value = cfg.shippingNote || "";
  }

  function switchAdminTab(tabName) {
    state.activeAdminTab = tabName;
    document.querySelectorAll(".admin-tab-btn").forEach(btn => {
      const active = btn.getAttribute("data-admin-tab") === tabName;
      btn.className = `admin-tab-btn px-4 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer ${
        active ? "border-amberbeam-600 text-amberbeam-600 bg-white" : "border-transparent text-slate-600 hover:text-slate-900"
      }`;
    });
    document.getElementById("adminPanelProducts").classList.toggle("hidden", tabName !== "products");
    document.getElementById("adminPanelBrand").classList.toggle("hidden", tabName !== "brand");
    document.getElementById("adminPanelDomain").classList.toggle("hidden", tabName !== "domain");
    const googlePanel = document.getElementById("adminPanelGoogle");
    if (googlePanel) googlePanel.classList.toggle("hidden", tabName !== "google");
    if (tabName === "google") {
      const seoInp = document.getElementById("seoBaseUrlInput");
      if (seoInp && !seoInp.value.trim()) {
        const loc = window.location.href.split("?")[0].split("#")[0].replace(/index\.html$/i, "");
        seoInp.value = /^https?:\/\/(?!localhost|127\.0\.0\.1)/i.test(loc)
          ? loc
          : `https://${(siteData.config && siteData.config.domain) || "ancar.vn"}/`;
      }
    }
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportDataJsFile() {
    const header = [
      "/**",
      " * DỮ LIỆU CHÍNH WEBSITE B2B ANCAR (Xuất lúc: " + new Date().toLocaleString("vi-VN") + ")",
      " * Hãy tải đè file data.js này lên kho GitHub của bạn để cập nhật website cho mọi khách hàng.",
      " */",
      ""
    ].join("\n");
    const content = `${header}window.SITE_DATA = ${JSON.stringify(siteData, null, 2)};\n`;
    downloadFile("data.js", content, "application/javascript;charset=utf-8");
    showToast("Đã tải file data.js! Hãy tải đè file này lên GitHub.");
  }

  function refreshAll() {
    updateDraftBar();
    applyConfig();
    renderHeroShortcuts();
    renderCategoryTabs();
    renderCatalog();
    renderPolicies();
    renderTechRefs();
    renderBasketUI();
    renderAdminProducts();
    updateDynamicSeoSchema();
    if (typeof heroCarouselRebuild === "function") heroCarouselRebuild();
    if (window.lucide) lucide.createIcons();
  }

  function openVf3Showroom() {
    const modal = document.getElementById("vf3ShowroomModal");
    const frame = document.getElementById("vf3ShowroomFrame");
    if (!modal || !frame) return;
    if (!vf3ModalLoaded) {
      frame.src = "vf3-showroom.html";
      vf3ModalLoaded = true;
    }
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    if (window.lucide) lucide.createIcons();
  }

  function closeVf3Showroom() {
    const modal = document.getElementById("vf3ShowroomModal");
    if (!modal) return;
    modal.classList.add("hidden");
    document.body.style.overflow = "";
  }

  function checkAdminTriggerFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const isHashAdmin = window.location.hash.toLowerCase() === "#admin";
    const isQueryAdmin = params.get("admin") === "1";
    let wasSessionUnlocked = false;
    try { wasSessionUnlocked = sessionStorage.getItem(ADMIN_SESSION_KEY) === "1"; } catch (e) {}

    if (isHashAdmin || isQueryAdmin) {
      unlockAdminUI(true);
    } else if (wasSessionUnlocked || isLocalDraft) {
      unlockAdminUI(false);
    }
  }

  function bindEvents() {
    window.addEventListener("hashchange", () => {
      if (window.location.hash.toLowerCase() === "#admin") {
        unlockAdminUI(true);
      }
    });

    // Secret owner shortcut: Ctrl + Shift + A
    document.addEventListener("keydown", e => {
      if (e.ctrlKey && e.shiftKey && (e.key === "A" || e.key === "a")) {
        e.preventDefault();
        unlockAdminUI(true);
        return;
      }
      if (e.key === "Escape") {
        closeProductModal();
        closeDrawer();
        closeVf3Showroom();
        closeAdminModal();
      }
    });

    // Draft bar controls
    document.getElementById("draftOpenAdminBtn").addEventListener("click", openAdminModal);
    document.getElementById("draftDownloadDataBtn").addEventListener("click", exportDataJsFile);
    document.getElementById("draftDiscardBtn").addEventListener("click", () => {
      if (!confirm("Bỏ bản chỉnh sửa nháp trên trình duyệt này và quay về dữ liệu gốc trong data.js?")) return;
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      siteData = deepClone(window.SITE_DATA || {});
      isLocalDraft = false;
      refreshAll();
      showToast("Đã quay về bản dữ liệu gốc trong data.js");
    });

    // Receive selected VF3 grille/taillight + car color from inline/modal VF3 Studio
    window.addEventListener("message", e => {
      const data = e.data;
      if (!data || data.type !== "ANCAR_ADD_VF3_QUOTE" || !Array.isArray(data.items)) return;
      data.items.forEach(item => {
        const existing = state.basket.find(b => b.id === item.id);
        if (existing) {
          existing.qty += 1;
          existing.name = item.name;
        } else {
          state.basket.push({
            id: item.id,
            sku: item.sku,
            name: item.name,
            unit: item.unit || "Bộ",
            image: item.image || "",
            qty: 1
          });
        }
      });
      saveBasket();
      renderBasketUI();
      showToast("Đã thêm " + data.items.map(i => i.sku).join(" + ") + " vào Giỏ báo giá!");
    });

    // Global trigger for VF3 Showroom modal
    document.addEventListener("click", e => {
      if (e.target.closest("[data-open-vf3-showroom]")) {
        openVf3Showroom();
      }
    });
    document.getElementById("closeVf3ShowroomBtn").addEventListener("click", closeVf3Showroom);
    document.getElementById("vf3AddComboBtn").addEventListener("click", () => {
      toggleBasket("vf3-calang-pro", 1);
      toggleBasket("vf3-denhau-pro", 1);
      closeVf3Showroom();
      openDrawer();
    });

    // Mobile menu
    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const mobileNavMenu = document.getElementById("mobileNavMenu");
    mobileMenuBtn.addEventListener("click", () => mobileNavMenu.classList.toggle("hidden"));
    document.querySelectorAll(".mobile-nav-link").forEach(link => {
      link.addEventListener("click", () => mobileNavMenu.classList.add("hidden"));
    });

    // Search sync
    const headerSearch = document.getElementById("headerSearchInput");
    const catalogSearch = document.getElementById("catalogSearchInput");
    headerSearch.addEventListener("input", e => {
      state.searchQuery = e.target.value;
      catalogSearch.value = state.searchQuery;
      renderCatalog();
    });
    headerSearch.addEventListener("keydown", e => {
      if (e.key === "Enter") document.getElementById("danh-muc").scrollIntoView({ behavior: "smooth" });
    });
    catalogSearch.addEventListener("input", e => {
      state.searchQuery = e.target.value;
      headerSearch.value = state.searchQuery;
      renderCatalog();
    });

    document.getElementById("statusFilter").addEventListener("change", e => {
      state.statusFilter = e.target.value;
      renderCatalog();
    });

    document.getElementById("viewGridBtn").addEventListener("click", () => {
      state.viewMode = "grid";
      renderCatalog();
    });
    document.getElementById("viewListBtn").addEventListener("click", () => {
      state.viewMode = "list";
      renderCatalog();
    });

    // Hero shortcuts & Category tabs
    document.getElementById("heroShortcuts").addEventListener("click", e => {
      const subBtn = e.target.closest("[data-shortcut-subcat]");
      if (subBtn) {
        state.activeCategory = "den-tang-sang";
        state.activeSubCategory = subBtn.getAttribute("data-shortcut-subcat");
        renderCategoryTabs();
        renderCatalog();
        document.getElementById("danh-muc").scrollIntoView({ behavior: "smooth" });
        return;
      }
      const btn = e.target.closest("[data-shortcut-cat]");
      if (!btn) return;
      state.activeCategory = btn.getAttribute("data-shortcut-cat");
      state.activeSubCategory = "all";
      renderCategoryTabs();
      renderCatalog();
      document.getElementById("danh-muc").scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("categoryTabs").addEventListener("click", e => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      state.activeCategory = btn.getAttribute("data-cat");
      state.activeSubCategory = "all";
      renderCategoryTabs();
      renderCatalog();
    });

    document.getElementById("subCategoryBar").addEventListener("click", e => {
      const btn = e.target.closest("[data-subcat]");
      if (!btn) return;
      state.activeCategory = "den-tang-sang";
      state.activeSubCategory = btn.getAttribute("data-subcat");
      renderCategoryTabs();
      renderCatalog();
    });

    document.querySelectorAll(".footer-cat-link").forEach(link => {
      link.addEventListener("click", () => {
        state.activeCategory = link.getAttribute("data-jump-cat");
        state.activeSubCategory = "all";
        renderCategoryTabs();
        renderCatalog();
      });
    });

    // Catalog delegation
    document.getElementById("catalogContainer").addEventListener("click", e => {
      const resetBtn = e.target.closest("#resetFiltersBtn");
      if (resetBtn) {
        state.activeCategory = "all";
        state.activeSubCategory = "all";
        state.searchQuery = "";
        state.statusFilter = "all";
        headerSearch.value = "";
        catalogSearch.value = "";
        document.getElementById("statusFilter").value = "all";
        renderCategoryTabs();
        renderCatalog();
        return;
      }
      const toggleBtn = e.target.closest("[data-toggle-basket]");
      if (toggleBtn) {
        toggleBasket(toggleBtn.getAttribute("data-toggle-basket"));
        return;
      }
      const openBtn = e.target.closest("[data-open-modal]");
      if (openBtn) {
        openProductModal(openBtn.getAttribute("data-open-modal"));
      }
    });

    // Product Modal delegation
    document.getElementById("closeModalBtn").addEventListener("click", closeProductModal);
    document.getElementById("productModal").addEventListener("click", e => {
      if (e.target.id === "productModal") closeProductModal();
    });
    document.getElementById("modalBody").addEventListener("click", e => {
      const prod = visibleProducts().find(p => p.id === state.activeModalProductId);
      if (!prod) return;
      const gallery = (prod.gallery && prod.gallery.length) ? prod.gallery : (prod.image ? [prod.image] : [fallbackSvgDataUri(prod.sku)]);

      const thumb = e.target.closest("[data-modal-thumb]");
      if (thumb) {
        state.activeModalImage = thumb.getAttribute("data-modal-thumb");
        renderModalBody(prod, gallery);
        return;
      }
      const tab = e.target.closest("[data-modal-tab]");
      if (tab) {
        state.activeModalTab = tab.getAttribute("data-modal-tab");
        renderModalBody(prod, gallery);
        return;
      }
      if (e.target.closest("#modalQtyMinus")) {
        const inp = document.getElementById("modalQtyInput");
        inp.value = Math.max(1, (parseInt(inp.value, 10) || 1) - 1);
        return;
      }
      if (e.target.closest("#modalQtyPlus")) {
        const inp = document.getElementById("modalQtyInput");
        inp.value = Math.min(999, (parseInt(inp.value, 10) || 1) + 1);
        return;
      }
      const presetQtyBtn = e.target.closest("[data-modal-preset-qty]");
      if (presetQtyBtn) {
        const inp = document.getElementById("modalQtyInput");
        if (inp) inp.value = presetQtyBtn.getAttribute("data-modal-preset-qty");
        return;
      }
      if (e.target.closest("#modalShareProdBtn")) {
        const url = new URL(window.location.href.split("#")[0]);
        url.searchParams.set("sp", prod.sku);
        copyText(url.toString()).then(() => showToast(`Đã sao chép link chia sẻ mã ${prod.sku}!`));
        return;
      }
      if (e.target.closest("#modalAddBasketBtn")) {
        const qty = Math.max(1, parseInt(document.getElementById("modalQtyInput").value, 10) || 1);
        toggleBasket(prod.id, qty);
        closeProductModal();
      }
    });

    // Kelvin switcher
    document.getElementById("kelvinBtns").addEventListener("click", e => {
      const btn = e.target.closest("[data-kelvin]");
      if (!btn) return;
      const k = btn.getAttribute("data-kelvin");
      const info = KELVIN_INFO[k];
      if (!info) return;
      document.querySelectorAll(".kelvin-btn").forEach(b => {
        const isSel = b.getAttribute("data-kelvin") === k;
        b.className = `kelvin-btn px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${isSel ? "bg-amberbeam-600 text-white" : "bg-white/10 text-slate-200 hover:bg-white/20"}`;
      });
      document.getElementById("kelvinBar").className = `h-3 w-full rounded-full ${info.barClass} mb-2 shadow-inner`;
      document.getElementById("kelvinTitle").textContent = info.title;
      document.getElementById("kelvinDesc").textContent = info.desc;
    });

    // Basket Drawer
    document.getElementById("openBasketBtn").addEventListener("click", openDrawer);
    document.getElementById("fabBasketBtn").addEventListener("click", openDrawer);
    document.getElementById("openBasketFromForm").addEventListener("click", openDrawer);
    document.getElementById("closeDrawerBtn").addEventListener("click", closeDrawer);
    document.getElementById("clearBasketBtn").addEventListener("click", () => {
      if (!state.basket.length) return;
      state.basket = [];
      saveBasket();
      renderCatalog();
      renderBasketUI();
      showToast("Đã xóa toàn bộ giỏ báo giá");
    });
    document.getElementById("basketDrawer").addEventListener("click", e => {
      if (e.target.id === "basketDrawer") closeDrawer();
    });
    document.getElementById("drawerBody").addEventListener("click", e => {
      const dec = e.target.closest("[data-qty-dec]");
      if (dec) {
        const item = state.basket.find(i => i.id === dec.getAttribute("data-qty-dec"));
        if (item && item.qty > 1) { item.qty -= 1; saveBasket(); renderBasketUI(); }
        return;
      }
      const inc = e.target.closest("[data-qty-inc]");
      if (inc) {
        const item = state.basket.find(i => i.id === inc.getAttribute("data-qty-inc"));
        if (item) { item.qty += 1; saveBasket(); renderBasketUI(); }
        return;
      }
      const rem = e.target.closest("[data-remove-basket]");
      if (rem) {
        const id = rem.getAttribute("data-remove-basket");
        state.basket = state.basket.filter(i => i.id !== id);
        saveBasket();
        renderCatalog();
        renderBasketUI();
      }
    });

    document.getElementById("goToFormBtn").addEventListener("click", () => {
      closeDrawer();
      document.getElementById("bao-gia").scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("copyZaloFromDrawerBtn").addEventListener("click", () => {
      copyText(buildQuoteText(false)).then(() => showToast("Đã sao chép danh sách mã hàng để dán vào Zalo!"));
    });

    // Floating Zalo quick action
    document.getElementById("fabZaloBtn").addEventListener("click", () => {
      const zaloDigits = cleanDigits((siteData.config || {}).zaloPhone);
      if (zaloDigits.length >= 9) {
        window.open(`https://zalo.me/${zaloDigits}`, "_blank", "noopener");
      } else {
        document.getElementById("bao-gia").scrollIntoView({ behavior: "smooth" });
        showToast("Điền danh sách cần báo giá tại đây hoặc cập nhật số Zalo trong #admin");
      }
    });

    // RFQ Form
    document.getElementById("rfqForm").addEventListener("submit", e => {
      e.preventDefault();
      const text = buildQuoteText(true);
      copyText(text).then(() => {
        const fb = document.getElementById("formFeedback");
        fb.textContent = "Đã tạo & sao chép nội dung yêu cầu báo giá! Bạn chỉ cần dán (Ctrl+V) vào khung chat Zalo để gửi cho kho sỉ ANCAR.";
        fb.classList.remove("hidden");
        showToast("Đã sao chép yêu cầu báo giá!");
        const zaloDigits = cleanDigits((siteData.config || {}).zaloPhone);
        if (zaloDigits.length >= 9) {
          window.open(`https://zalo.me/${zaloDigits}`, "_blank", "noopener");
        }
      });
    });

    document.getElementById("copyZaloFromFormBtn").addEventListener("click", () => {
      copyText(buildQuoteText(true)).then(() => showToast("Đã sao chép mẫu báo giá Zalo!"));
    });

    document.getElementById("sendEmailFromFormBtn").addEventListener("click", () => {
      const email = (siteData.config || {}).email || "sales@ancar.vn";
      const subject = encodeURIComponent(`Yêu cầu báo giá sỉ — ${(siteData.config || {}).brandName || "ANCAR"}`);
      const body = encodeURIComponent(buildQuoteText(true));
      window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    });

    document.getElementById("backToTopBtn").addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Admin Modal Controls
    document.getElementById("openAdminBtn").addEventListener("click", openAdminModal);
    document.getElementById("closeAdminBtn").addEventListener("click", closeAdminModal);
    document.getElementById("adminModal").addEventListener("click", e => {
      if (e.target.id === "adminModal") closeAdminModal();
    });
    document.querySelectorAll(".admin-tab-btn").forEach(btn => {
      btn.addEventListener("click", () => switchAdminTab(btn.getAttribute("data-admin-tab")));
    });

    document.getElementById("adminProdSearch").addEventListener("input", e => {
      state.adminSearch = e.target.value;
      renderAdminProducts();
    });
    document.getElementById("adminProdCatFilter").addEventListener("change", e => {
      state.adminCatFilter = e.target.value;
      renderAdminProducts();
    });

    document.getElementById("openNewProdEditorBtn").addEventListener("click", () => openProdEditor(null));
    document.getElementById("cancelProdEditorBtn").addEventListener("click", closeProdEditor);
    document.getElementById("cancelProdEditorBtn2").addEventListener("click", closeProdEditor);

    document.getElementById("editProdCat").addEventListener("change", e => {
      document.getElementById("editSubCatWrap").classList.toggle("hidden", e.target.value !== "den-tang-sang");
    });

    document.getElementById("editProdImageFile").addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      compressUploadedImage(file, dataUrl => {
        document.getElementById("editProdImage").value = dataUrl;
        showToast("Đã nén ảnh WebP gọn nhẹ thành công!");
      });
    });

    document.getElementById("prodEditorForm").addEventListener("submit", e => {
      e.preventDefault();
      const id = document.getElementById("editProdId").value || ("prod-" + Date.now());
      const sku = document.getElementById("editProdSku").value.trim().toUpperCase();
      const name = document.getElementById("editProdName").value.trim();
      if (!sku || !name) return;

      const category = document.getElementById("editProdCat").value;
      const subCategory = category === "den-tang-sang" ? document.getElementById("editProdSubCat").value : "";
      const imageVal = document.getElementById("editProdImage").value.trim();
      const shortSpecs = document.getElementById("editProdShortSpecs").value
        .split(",")
        .map(s => s.trim())
        .filter(Boolean);

      const features = document.getElementById("editProdFeatures").value
        .split("\n")
        .map(s => s.trim())
        .filter(Boolean);

      const specs = document.getElementById("editProdSpecsLines").value
        .split("\n")
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => {
          const idx = line.indexOf(":");
          if (idx === -1) return { label: "Thông số", value: line };
          return { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
        });

      const installNotes = document.getElementById("editProdInstall").value
        .split("\n")
        .map(s => s.trim())
        .filter(Boolean);

      const warrantyNotes = document.getElementById("editProdWarranty").value
        .split("\n")
        .map(s => s.trim())
        .filter(Boolean);

      const existingIdx = (siteData.products || []).findIndex(p => p.id === id);
      const existingObj = existingIdx >= 0 ? siteData.products[existingIdx] : null;
      let gallery = existingObj && Array.isArray(existingObj.gallery) ? [...existingObj.gallery] : [];
      if (imageVal && (!gallery.length || gallery[0] !== imageVal)) {
        gallery = [imageVal, ...gallery.filter(g => g !== imageVal)];
      }

      const record = {
        ...(existingObj || {}),
        id,
        sku,
        name,
        category,
        subCategory,
        image: imageVal,
        gallery,
        status: document.getElementById("editProdStatus").value,
        isNew: document.getElementById("editProdIsNew").checked,
        visible: document.getElementById("editProdVisible").checked,
        unit: document.getElementById("editProdUnit").value.trim() || "Cặp",
        shortSpecs: shortSpecs.length ? shortSpecs : ["Phân phối sỉ ANCAR"],
        summary: document.getElementById("editProdSummary").value.trim() || `${name} (${sku}) — phân phối sỉ cho gara & đại lý.`,
        features,
        specs: specs.length ? specs : [{ label: "Mã sản phẩm (SKU)", value: sku }],
        installNotes: installNotes.length ? installNotes : ["Liên hệ kỹ thuật kho ANCAR để được hỗ trợ theo đời xe."],
        warrantyNotes: warrantyNotes.length ? warrantyNotes : ["Bảo hành theo chính sách đại lý ANCAR."]
      };

      if (existingIdx >= 0) {
        siteData.products[existingIdx] = record;
        showToast(`Đã cập nhật mã ${sku}!`);
      } else {
        siteData.products.unshift(record);
        showToast(`Đã thêm mới mã ${sku}!`);
      }

      saveSiteData();
      closeProdEditor();
      refreshAll();
    });

    document.getElementById("adminProductsTbody").addEventListener("click", e => {
      const visBtn = e.target.closest("[data-admin-vis]");
      if (visBtn) {
        const p = siteData.products.find(x => x.id === visBtn.getAttribute("data-admin-vis"));
        if (p) {
          p.visible = p.visible === false ? true : false;
          saveSiteData();
          refreshAll();
          showToast(`${p.sku}: ${p.visible ? "Đã hiện trên web" : "Đã ẩn khỏi web"}`);
        }
        return;
      }
      const editBtn = e.target.closest("[data-admin-edit]");
      if (editBtn) {
        openProdEditor(editBtn.getAttribute("data-admin-edit"));
        return;
      }
      const delBtn = e.target.closest("[data-admin-del]");
      if (delBtn) {
        const p = siteData.products.find(x => x.id === delBtn.getAttribute("data-admin-del"));
        if (p && confirm(`Xóa mã [${p.sku}] ${p.name}?`)) {
          siteData.products = siteData.products.filter(x => x.id !== p.id);
          saveSiteData();
          refreshAll();
          showToast(`Đã xóa mã ${p.sku}`);
        }
        return;
      }
      const upBtn = e.target.closest("[data-admin-up]");
      if (upBtn) {
        const idx = Number(upBtn.getAttribute("data-admin-up"));
        if (idx > 0) {
          const tmp = siteData.products[idx - 1];
          siteData.products[idx - 1] = siteData.products[idx];
          siteData.products[idx] = tmp;
          saveSiteData();
          refreshAll();
        }
        return;
      }
      const downBtn = e.target.closest("[data-admin-down]");
      if (downBtn) {
        const idx = Number(downBtn.getAttribute("data-admin-down"));
        if (idx < siteData.products.length - 1) {
          const tmp = siteData.products[idx + 1];
          siteData.products[idx + 1] = siteData.products[idx];
          siteData.products[idx] = tmp;
          saveSiteData();
          refreshAll();
        }
      }
    });

    document.getElementById("adminProductsTbody").addEventListener("change", e => {
      const sel = e.target.closest("[data-admin-status]");
      if (sel) {
        const p = siteData.products.find(x => x.id === sel.getAttribute("data-admin-status"));
        if (p) {
          p.status = sel.value;
          saveSiteData();
          refreshAll();
          showToast(`Đã cập nhật kho cho ${p.sku}`);
        }
      }
    });

    document.getElementById("brandConfigForm").addEventListener("submit", e => {
      e.preventDefault();
      siteData.config.brandName = document.getElementById("cfgBrandName").value.trim() || "ANCAR";
      siteData.config.domain = document.getElementById("cfgDomain").value.trim() || "ancar.vn";
      siteData.config.zaloPhone = document.getElementById("cfgZalo").value.trim();
      siteData.config.hotline = document.getElementById("cfgHotline").value.trim();
      siteData.config.email = document.getElementById("cfgEmail").value.trim();
      siteData.config.workingHours = document.getElementById("cfgHours").value.trim();
      siteData.config.warehouseAddress = document.getElementById("cfgAddress").value.trim();
      siteData.config.shippingNote = document.getElementById("cfgShipping").value.trim();
      saveSiteData();
      refreshAll();
      showToast("Đã lưu thông tin thương hiệu! Hãy tải data.js để cập nhật lên GitHub.");
    });

    document.getElementById("resetDefaultDataBtn").addEventListener("click", () => {
      if (!confirm("Khôi phục toàn bộ dữ liệu về đúng file data.js gốc hiện tại?")) return;
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      siteData = deepClone(window.SITE_DATA || {});
      isLocalDraft = false;
      fillBrandForm();
      refreshAll();
      showToast("Đã khôi phục dữ liệu từ data.js gốc!");
    });

    document.getElementById("exportDataJsBtn").addEventListener("click", exportDataJsFile);
    document.getElementById("quickExportTopBtn").addEventListener("click", exportDataJsFile);

    document.getElementById("downloadCnameBtn").addEventListener("click", () => {
      const dom = ((siteData.config || {}).domain || "ancar.vn").trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
      downloadFile("CNAME", dom, "text/plain;charset=utf-8");
      showToast(`Đã tải file CNAME (${dom})!`);
    });

    const dlSitemapBtn = document.getElementById("downloadSitemapBtn");
    if (dlSitemapBtn) {
      dlSitemapBtn.addEventListener("click", () => {
        const base = document.getElementById("seoBaseUrlInput").value;
        downloadFile("sitemap.xml", buildSitemapXml(base), "application/xml;charset=utf-8");
        showToast("Đã tải sitemap.xml! Hãy tải đè file này lên kho GitHub.");
      });
    }

    const dlRobotsBtn = document.getElementById("downloadRobotsBtn");
    if (dlRobotsBtn) {
      dlRobotsBtn.addEventListener("click", () => {
        const base = document.getElementById("seoBaseUrlInput").value;
        downloadFile("robots.txt", buildRobotsTxt(base), "text/plain;charset=utf-8");
        showToast("Đã tải robots.txt! Hãy tải đè file này lên kho GitHub.");
      });
    }

    document.getElementById("exportJsonBtn").addEventListener("click", () => {
      downloadFile("ancar-backup.json", JSON.stringify(siteData, null, 2), "application/json;charset=utf-8");
      showToast("Đã sao lưu file ancar-backup.json!");
    });

    document.getElementById("importJsonInput").addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (parsed && parsed.config && Array.isArray(parsed.products)) {
            siteData = parsed;
            saveSiteData();
            fillBrandForm();
            refreshAll();
            showToast("Đã nhập dữ liệu JSON thành công!");
          } else {
            showToast("File JSON không đúng định dạng ANCAR.");
          }
        } catch (err) {
          showToast("Không thể đọc file JSON.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });
  }

  bindEvents();
  refreshAll();
  checkAdminTriggerFromUrl();

  // Shareable Deep-Links (?sp=SKU, ?cat=..., ?vf3=1) + 3D Hero Showroom Carousel
  (function initHeroShowroomCarousel() {
    const stage = document.getElementById("heroShowroom");
    const track = document.getElementById("heroCarouselTrack");
    const prevBtn = document.getElementById("heroPrevBtn");
    const nextBtn = document.getElementById("heroNextBtn");
    const captionBtn = document.getElementById("heroActiveCaption");
    const captionName = document.getElementById("heroCaptionName");
    if (!stage || !track) return;

    let items = [];
    let cardEls = [];
    let position = 0;      // current animated floating index
    let targetPos = 0;     // target floating index
    let rafId = 0;
    let autoTimer = null;
    let isHovered = false;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartPos = 0;
    let dragMoved = false;

    function wrapDiff(idx, center, len) {
      if (len === 0) return 0;
      let d = (idx - center) % len;
      if (d > len / 2) d -= len;
      if (d < -len / 2) d += len;
      return d;
    }

    function activeIndex() {
      if (!items.length) return 0;
      return ((Math.round(targetPos) % items.length) + items.length) % items.length;
    }

    function updateCaption() {
      if (!items.length || !captionName || !captionBtn) return;
      const p = items[activeIndex()];
      if (p) {
        captionName.textContent = p.name;
        captionBtn.setAttribute("data-active-pid", p.id);
      }
    }

    function renderFrame() {
      rafId = 0;
      if (!items.length) return;

      const diff = targetPos - position;
      if (!isDragging && Math.abs(diff) > 0.0008) {
        position += diff * 0.14;
        rafId = requestAnimationFrame(renderFrame);
      } else if (!isDragging) {
        position = targetPos;
      }

      const vw = stage.clientWidth || window.innerWidth || 1024;
      const spacing = vw < 640 ? 235 : vw < 1024 ? 335 : 420;
      const maxVisibleOffset = vw < 640 ? 1.45 : 2.15;

      for (let i = 0; i < cardEls.length; i++) {
        const el = cardEls[i];
        const offset = wrapDiff(i, position, items.length);
        const abs = Math.abs(offset);

        if (abs > maxVisibleOffset) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          el.style.transform = "translate3d(-50%, -50%, 0) scale(0.45)";
          continue;
        }

        const dx = (offset * spacing).toFixed(1);
        const dy = (Math.min(2, abs) * 10).toFixed(1);
        const scale = Math.max(0.42, 1 - 0.39 * abs).toFixed(4);
        const blur = abs < 0.03 ? 0 : (5.4 * Math.min(1.5, abs)).toFixed(2);
        const opacity = Math.max(0, 1 - 0.42 * abs).toFixed(3);
        const zIndex = Math.round(20 - abs * 6);

        el.style.transform = `translate3d(calc(-50% + ${dx}px), calc(-50% + ${dy}px), 0px) scale(${scale})`;
        el.style.filter = blur > 0 ? `blur(${blur}px)` : "none";
        el.style.opacity = opacity;
        el.style.zIndex = String(zIndex);
        el.style.pointerEvents = abs < 1.35 ? "auto" : "none";
      }
    }

    function requestTick() {
      if (!rafId) rafId = requestAnimationFrame(renderFrame);
    }

    function stepBy(delta) {
      if (!items.length) return;
      targetPos = Math.round(targetPos) + delta;
      updateCaption();
      requestTick();
    }

    function startAuto() {
      stopAuto();
      autoTimer = setInterval(() => {
        if (!isHovered && !isDragging && document.visibilityState !== "hidden") {
          stepBy(1);
        }
      }, 3400);
    }

    function stopAuto() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    function buildSlides() {
      items = visibleProducts().filter(p => p.image);
      if (!items.length) {
        track.innerHTML = "";
        cardEls = [];
        return;
      }
      position = 0;
      targetPos = 0;
      track.innerHTML = items.map((p, idx) => `
        <button type="button"
          class="ancar-slide-card group focus:outline-none cursor-pointer"
          data-slide-idx="${idx}"
          data-pid="${escapeHtml(p.id)}"
          aria-label="Xem chi tiết ${escapeHtml(p.name)}">
          <div class="relative w-[215px] h-[190px] sm:w-[270px] sm:h-[235px] lg:w-[310px] lg:h-[260px] rounded-2xl overflow-hidden bg-white shadow-[0_24px_60px_rgba(0,0,0,0.72)] ring-1 ring-white/25 flex items-center justify-center p-2.5">
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" draggable="false" decoding="async"
              class="w-full h-full object-contain rounded-xl pointer-events-none select-none transition-transform duration-300 group-hover:scale-[1.03]" />
          </div>
          <div class="mx-auto mt-2.5 h-3 w-[78%] rounded-full bg-black/55 blur-md pointer-events-none"></div>
        </button>
      `).join("");
      cardEls = Array.from(track.querySelectorAll(".ancar-slide-card"));
      updateCaption();
      renderFrame();
    }

    heroCarouselRebuild = buildSlides;

    if (prevBtn) prevBtn.addEventListener("click", () => stepBy(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => stepBy(1));
    if (captionBtn) {
      captionBtn.addEventListener("click", () => {
        const pid = captionBtn.getAttribute("data-active-pid");
        if (pid) openProductModal(pid);
      });
    }

    track.addEventListener("click", e => {
      if (dragMoved) return;
      const card = e.target.closest(".ancar-slide-card");
      if (!card || !items.length) return;
      const idx = Number(card.getAttribute("data-slide-idx"));
      const off = wrapDiff(idx, Math.round(targetPos), items.length);
      if (Math.abs(off) < 0.4) {
        openProductModal(card.getAttribute("data-pid"));
      } else {
        targetPos = Math.round(targetPos) + off;
        updateCaption();
        requestTick();
      }
    });

    stage.addEventListener("mouseenter", () => { isHovered = true; });
    stage.addEventListener("mouseleave", () => { isHovered = false; });

    stage.addEventListener("pointerdown", e => {
      if (e.target.closest("#heroPrevBtn, #heroNextBtn, #heroActiveCaption")) return;
      isDragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartPos = position;
      stage.classList.add("is-dragging");
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    });

    stage.addEventListener("pointermove", e => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 6) dragMoved = true;
      const vw = stage.clientWidth || 800;
      const spacing = vw < 640 ? 235 : vw < 1024 ? 335 : 420;
      position = dragStartPos - dx / spacing;
      targetPos = position;
      renderFrame();
    });

    function finishDrag() {
      if (!isDragging) return;
      isDragging = false;
      stage.classList.remove("is-dragging");
      targetPos = Math.round(position);
      updateCaption();
      requestTick();
      setTimeout(() => { dragMoved = false; }, 60);
    }

    stage.addEventListener("pointerup", finishDrag);
    stage.addEventListener("pointercancel", finishDrag);
    window.addEventListener("resize", () => requestTick());

    buildSlides();
    startAuto();
  })();

  // Share catalog button & Deep-link URL handling (?sp=SKU, ?cat=..., ?vf3=1)
  const shareCatalogBtn = document.getElementById("shareCatalogBtn");
  if (shareCatalogBtn) {
    shareCatalogBtn.addEventListener("click", () => {
      const cleanUrl = window.location.href.split("?")[0].split("#")[0];
      if (navigator.share) {
        navigator.share({
          title: document.title,
          text: "Danh mục sỉ Đèn LED, Bi gầm, Đèn pha & Đồ chơi VF 3 — ANCAR",
          url: cleanUrl
        }).catch(() => {});
      } else {
        copyText(cleanUrl).then(() => showToast("Đã sao chép link website để gửi cho khách hàng!"));
      }
    });
  }

  (function applyCustomerDeepLinks() {
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get("cat");
    const subParam = params.get("sub");
    const spParam = params.get("sp");
    const vf3Param = params.get("vf3");

    if (catParam && (siteData.categories || []).some(c => c.id === catParam)) {
      state.activeCategory = catParam;
      if (subParam) state.activeSubCategory = subParam;
      renderCategoryTabs();
      renderCatalog();
    }
    if (spParam) {
      const key = spParam.trim().toLowerCase();
      const found = visibleProducts().find(p => p.sku.toLowerCase() === key || p.id.toLowerCase() === key);
      if (found) {
        document.title = `${found.name} (${found.sku}) — Giá Sỉ Đại Lý & Gara | ${(siteData.config || {}).brandName || "ANCAR"}`;
        const metaDesc = document.getElementById("metaDesc");
        if (metaDesc && found.summary) metaDesc.setAttribute("content", `${found.name} (${found.sku}): ${found.summary}`);
        const ogTitle = document.getElementById("ogTitle");
        if (ogTitle) ogTitle.setAttribute("content", `${found.name} (${found.sku}) — Phân phối sỉ ANCAR`);
        openProductModal(found.id);
      }
    } else if (vf3Param === "1") {
      openVf3Showroom();
    }
  })();
})();
