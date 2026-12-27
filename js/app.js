/**
 * ============================================================================
 * KADAR FRAGRANCES — STOREFRONT APPLICATION LOGIC (VANILLA ES6+)
 * ============================================================================
 * Handles:
 *  - Dynamic rendering from STORE_CONFIG & PRODUCTS (js/data.js)
 *  - Real-time search, category pills, fragrance family filter, and sorting
 *  - Product Detail Modal with Scent Pyramid, dynamic size pricing, & WhatsApp enquiry
 *  - Slide-over Shopping Bag & Wishlist drawers persisted in localStorage
 *  - Native <a href="https://wa.me/..."> WhatsApp checkout & enquiry links
 *    (mobile-safe, avoids blocked window.open() popups on iOS/Android)
 */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    CART: "kadar_fragrances_cart_v1",
    WISHLIST: "kadar_fragrances_wishlist_v1"
  };

  // Application State
  const state = {
    searchQuery: "",
    activeCategory: "All",
    activeFamily: "All",
    sortBy: "featured",
    cart: [],
    wishlist: [],
    activeModalProductId: null,
    activeModalVariantIndex: 0,
    activeModalQty: 1,
    customerName: "",
    customerNotes: ""
  };

  // Safe localStorage helpers
  function loadStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      // Ignore storage quota / private mode restrictions
    }
  }

  // Currency formatter
  function formatPrice(amount) {
    const cfg = window.STORE_CONFIG;
    const formatted = Number(amount || 0).toLocaleString(cfg.currencyLocale || "en-IN");
    return `${cfg.currencySymbol}${formatted}`;
  }

  // Build native WhatsApp URL
  function buildWhatsAppUrl(messageText) {
    const num = String(window.STORE_CONFIG.whatsappNumber || "").replace(/[^0-9]/g, "");
    return `https://wa.me/${num}?text=${encodeURIComponent(messageText)}`;
  }

  // Toast feedback
  let toastTimer = null;
  function showToast(message) {
    const toastEl = document.getElementById("toast-container");
    const toastMsg = document.getElementById("toast-message");
    if (!toastEl || !toastMsg) return;
    toastMsg.textContent = message;
    toastEl.classList.remove("toast-hidden");
    toastEl.classList.add("toast-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("toast-visible");
      toastEl.classList.add("toast-hidden");
    }, 2600);
  }

  // Hydrate static brand copy from STORE_CONFIG
  function hydrateBrandContent() {
    const cfg = window.STORE_CONFIG;

    document.title = `${cfg.brandName} — ${cfg.brandTagline}`;
    setText("announcement-text", cfg.announcementText);
    setText("header-brand", cfg.brandName);
    setText("mobile-menu-brand", cfg.brandName);
    setText("footer-brand", cfg.brandName);
    setText("footer-tagline", cfg.brandTagline);

    // Hero
    setText("hero-eyebrow", cfg.hero.eyebrow);
    setText("hero-headline", cfg.hero.headline);
    setText("hero-subheadline", cfg.hero.subheadline);
    const primaryCta = document.getElementById("hero-cta-primary");
    if (primaryCta) {
      primaryCta.innerHTML = `<span>${escapeHtml(cfg.hero.ctaPrimary)}</span><i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i>`;
    }
    setText("hero-cta-secondary", cfg.hero.ctaSecondary);
    const heroImg = document.getElementById("hero-image");
    if (heroImg) {
      heroImg.src = cfg.hero.image;
      heroImg.alt = cfg.hero.imageAlt;
    }

    // Craft section
    setText("craft-eyebrow", cfg.craft.eyebrow);
    setText("craft-headline", cfg.craft.headline);
    setText("craft-lead", cfg.craft.lead);
    setText("craft-body", cfg.craft.body);
    const craftImg = document.getElementById("craft-image");
    if (craftImg) {
      craftImg.src = cfg.craft.image;
      craftImg.alt = cfg.craft.imageAlt;
    }

    const pillarsContainer = document.getElementById("craft-pillars");
    if (pillarsContainer && Array.isArray(cfg.craft.pillars)) {
      pillarsContainer.innerHTML = cfg.craft.pillars
        .map(
          (p) => `
          <div class="pillar-card p-3 sm:p-5 rounded-[1.25rem] sm:rounded-[1.5rem] text-center sm:text-left">
            <p class="text-[9px] sm:text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.16em] text-[#9A7F58]">${escapeHtml(p.label)}</p>
            <p class="font-serif-luxury text-lg sm:text-2xl text-[#141414] mt-1 leading-tight">${escapeHtml(p.value)}</p>
          </div>
        `
        )
        .join("");
    }

    // Footer Contact & Socials
    setText("footer-address", cfg.contact.address);
    setText("footer-hours", cfg.contact.hours);

    const phoneEl = document.getElementById("footer-phone");
    if (phoneEl) {
      phoneEl.textContent = cfg.contact.phoneDisplay;
      phoneEl.href = buildWhatsAppUrl(cfg.whatsappDefaultGreeting);
    }

    const socialContainer = document.getElementById("footer-socials");
    if (socialContainer && Array.isArray(cfg.socialLinks)) {
      socialContainer.innerHTML = cfg.socialLinks
        .map((s) => {
          const isExternal = s.url.startsWith("http");
          const attrs = isExternal ? 'target="_blank" rel="noopener noreferrer"' : "";
          return `<a href="${escapeHtml(s.url)}" ${attrs} class="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#5C5852] hover:text-[#141414] transition-colors">${escapeHtml(s.label)}</a>`;
        })
        .join("");
    }

    // Floating WhatsApp quick-chat link
    const floatingWa = document.getElementById("floating-wa-link");
    if (floatingWa) {
      floatingWa.href = buildWhatsAppUrl(cfg.whatsappDefaultGreeting);
    }

    // Copyright year
    setText("footer-copyright", `© ${new Date().getFullYear()} ${cfg.brandName}. All rights reserved.`);
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el && value !== undefined && value !== null) {
      el.textContent = value;
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Render Category Pills & Fragrance Family Chips
  function renderFilters() {
    const cfg = window.STORE_CONFIG;

    // Horizontal Category Pills
    const catRail = document.getElementById("category-pills");
    if (catRail) {
      catRail.innerHTML = cfg.categories
        .map((cat) => {
          const active = state.activeCategory === cat ? "active" : "";
          return `<button type="button" data-category="${escapeHtml(cat)}" class="pill-btn ${active} shrink-0 px-4 py-2 rounded-full text-xs uppercase tracking-[0.14em] font-medium cursor-pointer">${escapeHtml(cat)}</button>`;
        })
        .join("");
    }

    // Desktop Fragrance Family Pills
    const famRail = document.getElementById("family-pills");
    if (famRail) {
      famRail.innerHTML = cfg.fragranceFamilies
        .map((fam) => {
          const active = state.activeFamily === fam ? "active" : "";
          const label = fam === "All" ? "All Notes" : fam;
          return `<button type="button" data-family="${escapeHtml(fam)}" class="family-pill ${active} shrink-0 px-3.5 py-1.5 rounded-full text-[11px] uppercase tracking-[0.14em] font-medium cursor-pointer">${escapeHtml(label)}</button>`;
        })
        .join("");
    }

    // Mobile Filter Drawer Family Pills
    const mobileFamRail = document.getElementById("mobile-family-pills");
    if (mobileFamRail) {
      mobileFamRail.innerHTML = cfg.fragranceFamilies
        .map((fam) => {
          const active = state.activeFamily === fam ? "active" : "";
          const label = fam === "All" ? "All Families" : fam;
          return `<button type="button" data-family="${escapeHtml(fam)}" class="family-pill ${active} px-4 py-2 rounded-full text-xs uppercase tracking-[0.14em] font-medium cursor-pointer">${escapeHtml(label)}</button>`;
        })
        .join("");
    }

    // Active Filter Indicator on Mobile Filter Button
    const filterBadge = document.getElementById("mobile-filter-badge");
    const activeCount = (state.activeFamily !== "All" ? 1 : 0) + (state.sortBy !== "featured" ? 1 : 0);
    if (filterBadge) {
      if (activeCount > 0) {
        filterBadge.textContent = String(activeCount);
        filterBadge.classList.remove("hidden");
      } else {
        filterBadge.classList.add("hidden");
      }
    }
  }

  // Filter & Sort Products
  function getFilteredProducts() {
    const q = state.searchQuery.trim().toLowerCase();
    let list = window.PRODUCTS.filter((p) => {
      if (state.activeCategory !== "All" && p.category !== state.activeCategory) return false;
      if (state.activeFamily !== "All" && p.family !== state.activeFamily) return false;
      if (q) {
        const haystack = [
          p.name,
          p.subtitle,
          p.category,
          p.family,
          p.shortNotes,
          p.description,
          ...p.pyramid.top,
          ...p.pyramid.heart,
          ...p.pyramid.base
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    list = [...list];
    if (state.sortBy === "price-asc") {
      list.sort((a, b) => a.variants[0].price - b.variants[0].price);
    } else if (state.sortBy === "price-desc") {
      list.sort((a, b) => b.variants[0].price - a.variants[0].price);
    } else {
      list.sort((a, b) => (a.featuredOrder || 99) - (b.featuredOrder || 99));
    }

    return list;
  }

  // Render Product Grid (Curvy Sculptural Cards)
  function renderProducts() {
    const grid = document.getElementById("product-grid");
    const emptyState = document.getElementById("empty-catalog-state");
    const countLabel = document.getElementById("results-count");
    if (!grid) return;

    const products = getFilteredProducts();
    if (countLabel) {
      countLabel.textContent = `${products.length} ${products.length === 1 ? "Fragrance" : "Fragrances"}`;
    }

    if (products.length === 0) {
      grid.innerHTML = "";
      if (emptyState) emptyState.classList.remove("hidden");
      return;
    }

    if (emptyState) emptyState.classList.add("hidden");

    grid.innerHTML = products
      .map((p) => {
        const baseVariant = p.variants[0];
        const isWished = state.wishlist.includes(p.id);
        const stockBadge = !p.inStock
          ? `<span class="max-w-full truncate px-2.5 sm:px-3 py-1 bg-[#141414]/88 text-[#FAF9F6] text-[9px] sm:text-[10px] uppercase tracking-[0.1em] sm:tracking-[0.14em] rounded-full">Out of Stock</span>`
          : p.badge
          ? `<span class="max-w-full truncate px-2.5 sm:px-3 py-1 glass-surface text-[#141414] text-[9px] sm:text-[10px] uppercase tracking-[0.1em] sm:tracking-[0.14em] rounded-full">${escapeHtml(p.badge)}</span>`
          : "";

        const compareHtml = baseVariant.compareAtPrice
          ? `<span class="text-xs text-[#8C857B] line-through ml-1.5">${formatPrice(baseVariant.compareAtPrice)}</span>`
          : "";

        return `
        <article class="product-card group flex flex-col">
          <div class="relative aspect-[3/4] w-full overflow-hidden bg-[#F2EFE9] rounded-[1.75rem] shadow-[0_12px_32px_-16px_rgba(20,20,20,0.14)] cursor-pointer" data-open-modal="${escapeHtml(p.id)}">
            <img
              src="${escapeHtml(p.image)}"
              alt="${escapeHtml(p.name)}"
              loading="lazy"
              class="product-img w-full h-full object-cover ${!p.inStock ? "opacity-75 grayscale-[20%]" : ""}"
            />
            <div class="absolute top-2.5 left-2.5 right-2.5 sm:top-3 sm:left-3 sm:right-3 flex items-center justify-between gap-2 pointer-events-none z-10">
              <div class="min-w-0 flex items-center">
                ${stockBadge}
              </div>
              <button
                type="button"
                data-toggle-wishlist="${escapeHtml(p.id)}"
                aria-label="${isWished ? "Remove from wishlist" : "Save to wishlist"}"
                class="pointer-events-auto shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full glass-surface flex items-center justify-center text-[#141414] hover:bg-[#FAF9F6] transition-transform hover:scale-105 cursor-pointer"
              >
                <i data-lucide="heart" class="w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWished ? "fill-[#B89B72] text-[#B89B72]" : "text-[#141414]"}"></i>
              </button>
            </div>
            ${
              p.inStock
                ? `<button
                    type="button"
                    data-quick-add="${escapeHtml(p.id)}"
                    class="hidden sm:flex absolute bottom-3 left-3 right-3 py-2.5 glass-surface text-[#141414] text-[11px] uppercase tracking-[0.15em] font-medium justify-center items-center gap-1.5 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 hover:bg-[#141414] hover:text-[#FAF9F6] hover:border-[#141414] rounded-full cursor-pointer shadow-sm"
                  >
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i> Quick Add · ${escapeHtml(baseVariant.size)}
                  </button>`
                : ""
            }
          </div>

          <div class="pt-3.5 px-1 flex flex-col flex-1">
            <div class="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em] text-[#B89B72]">
              <span>${escapeHtml(p.category)}</span>
              <span class="px-2 py-0.5 rounded-full bg-[#F2EFE9] text-[#5C5852]">${escapeHtml(p.family)}</span>
            </div>
            <button
              type="button"
              data-open-modal="${escapeHtml(p.id)}"
              class="text-left font-serif-luxury text-lg sm:text-xl text-[#141414] mt-1.5 leading-snug hover:text-[#B89B72] transition-colors cursor-pointer"
            >
              ${escapeHtml(p.name)}
            </button>
            <p class="text-[11px] sm:text-xs text-[#5C5852] mt-1 line-clamp-1">${escapeHtml(p.shortNotes)}</p>
            <div class="mt-auto pt-3 flex items-baseline justify-between gap-2">
              <div class="flex items-baseline flex-wrap">
                <span class="text-sm font-medium text-[#141414]">${formatPrice(baseVariant.price)}</span>
                ${compareHtml}
              </div>
              <span class="text-[10px] uppercase tracking-[0.14em] text-[#8C857B]">${escapeHtml(baseVariant.size)}</span>
            </div>
          </div>
        </article>
      `;
      })
      .join("");

    refreshIcons();
  }

  // Helper to render scent notes as rounded pill chips
  function renderNoteChips(containerId, notes) {
    const el = document.getElementById(containerId);
    if (!el || !Array.isArray(notes)) return;
    el.innerHTML = notes
      .map(
        (n) =>
          `<span class="note-chip px-3 py-1 rounded-full text-[11px] text-[#141414]">${escapeHtml(n)}</span>`
      )
      .join("");
  }

  // Product Detail Modal
  function openProductModal(productId) {
    const product = window.PRODUCTS.find((p) => p.id === productId);
    if (!product) return;

    state.activeModalProductId = product.id;
    state.activeModalVariantIndex = 0;
    state.activeModalQty = 1;

    renderProductModal();
    const modal = document.getElementById("product-modal-backdrop");
    if (modal) {
      modal.classList.add("open");
      document.body.style.overflow = "hidden";
    }
  }

  function closeProductModal() {
    const modal = document.getElementById("product-modal-backdrop");
    if (modal) {
      modal.classList.remove("open");
      document.body.style.overflow = "";
    }
    state.activeModalProductId = null;
  }

  function renderProductModal() {
    const product = window.PRODUCTS.find((p) => p.id === state.activeModalProductId);
    if (!product) return;

    const variant = product.variants[state.activeModalVariantIndex] || product.variants[0];
    const isWished = state.wishlist.includes(product.id);

    const imgEl = document.getElementById("modal-product-image");
    if (imgEl) {
      imgEl.src = product.image;
      imgEl.alt = product.name;
    }

    setText("modal-category", `${product.category} · ${product.family}`);
    setText("modal-title", product.name);
    setText("modal-subtitle", product.subtitle);
    setText("modal-description", product.description);
    setText("modal-longevity", product.longevity);
    setText("modal-sillage", product.sillage);
    setText("modal-price", formatPrice(variant.price));

    const compareEl = document.getElementById("modal-compare-price");
    if (compareEl) {
      if (variant.compareAtPrice) {
        compareEl.textContent = formatPrice(variant.compareAtPrice);
        compareEl.classList.remove("hidden");
      } else {
        compareEl.classList.add("hidden");
      }
    }

    const stockEl = document.getElementById("modal-stock-status");
    if (stockEl) {
      if (product.inStock) {
        stockEl.innerHTML = `<span class="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#4A6B53]"><span class="w-1.5 h-1.5 rounded-full bg-[#4A6B53]"></span> In Stock · Ready to Dispatch</span>`;
      } else {
        stockEl.innerHTML = `<span class="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#8C5A4B]"><span class="w-1.5 h-1.5 rounded-full bg-[#8C5A4B]"></span> Out of Stock · Next Batch Macerating</span>`;
      }
    }

    // Scent Pyramid Pill Chips (staggered Top -> Heart -> Base cascade)
    renderNoteChips("modal-top-notes", product.pyramid.top, 60);
    renderNoteChips("modal-heart-notes", product.pyramid.heart, 200);
    renderNoteChips("modal-base-notes", product.pyramid.base, 340);

    // Curvy Size / Variant Selector Cards
    const variantsEl = document.getElementById("modal-variants");
    if (variantsEl) {
      variantsEl.innerHTML = product.variants
        .map((v, idx) => {
          const selected = idx === state.activeModalVariantIndex ? "selected" : "";
          return `
            <button
              type="button"
              data-select-variant="${idx}"
              class="variant-btn ${selected} flex-1 min-w-[120px] px-4 py-3 rounded-2xl text-left cursor-pointer"
            >
              <span class="block text-xs font-medium text-[#141414]">${escapeHtml(v.size)}</span>
              <span class="block text-[11px] text-[#5C5852] mt-0.5">${formatPrice(v.price)}</span>
            </button>
          `;
        })
        .join("");
    }

    // Quantity
    setText("modal-qty-value", String(state.activeModalQty));

    // Add to Bag Button
    const addBtn = document.getElementById("modal-add-to-bag");
    if (addBtn) {
      addBtn.disabled = !product.inStock;
      addBtn.innerHTML = product.inStock
        ? `<i data-lucide="shopping-bag" class="w-4 h-4"></i><span>Add to Bag · ${formatPrice(variant.price * state.activeModalQty)}</span>`
        : `<span>Currently Unavailable</span>`;
    }

    // Wishlist toggle in modal
    const wishBtn = document.getElementById("modal-wishlist-btn");
    if (wishBtn) {
      wishBtn.setAttribute("aria-label", isWished ? "Remove from wishlist" : "Save to wishlist");
      wishBtn.innerHTML = `<i data-lucide="heart" class="w-4 h-4 ${isWished ? "fill-[#B89B72] text-[#B89B72]" : "text-[#141414]"}"></i>`;
    }

    // Native WhatsApp Single-Product Enquiry Link
    const waEnquire = document.getElementById("modal-wa-enquire");
    if (waEnquire) {
      const enquiryMsg = product.inStock
        ? `Hello ${window.STORE_CONFIG.brandName}, I'd like to enquire about *${product.name}* (${variant.size} — ${formatPrice(variant.price)}). Could you share more details or availability?`
        : `Hello ${window.STORE_CONFIG.brandName}, I saw *${product.name}* (${variant.size}) is currently out of stock. Could you notify me when the next batch is ready?`;
      waEnquire.href = buildWhatsAppUrl(enquiryMsg);
    }

    refreshIcons();
  }

  // Cart Operations
  function addToCart(productId, variantIndex = 0, qty = 1) {
    const product = window.PRODUCTS.find((p) => p.id === productId);
    if (!product || !product.inStock) return;
    const variant = product.variants[variantIndex] || product.variants[0];
    const key = `${product.id}__${variant.size}`;

    const existing = state.cart.find((item) => item.key === key);
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        key,
        productId: product.id,
        name: product.name,
        size: variant.size,
        price: variant.price,
        image: product.image,
        qty
      });
    }

    saveStorage(STORAGE_KEYS.CART, state.cart);
    renderCart();
    showToast(`Added ${product.name} (${variant.size}) to your bag`);
  }

  function updateCartQty(itemKey, delta) {
    const idx = state.cart.findIndex((i) => i.key === itemKey);
    if (idx === -1) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }
    saveStorage(STORAGE_KEYS.CART, state.cart);
    renderCart();
  }

  function removeCartItem(itemKey) {
    state.cart = state.cart.filter((i) => i.key !== itemKey);
    saveStorage(STORAGE_KEYS.CART, state.cart);
    renderCart();
  }

  function getCartTotals() {
    const count = state.cart.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = state.cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    return { count, subtotal };
  }

  // Build formatted WhatsApp Checkout Message
  function buildCartWhatsAppMessage() {
    const cfg = window.STORE_CONFIG;
    const { subtotal } = getCartTotals();
    const lines = [
      `Hello *${cfg.brandName}*, I would like to place an order:`,
      ""
    ];

    state.cart.forEach((item, index) => {
      const lineTotal = item.price * item.qty;
      lines.push(
        `${index + 1}. *${item.name}* (${item.size}) × ${item.qty} — ${formatPrice(item.price)} each (Subtotal: ${formatPrice(lineTotal)})`
      );
    });

    lines.push("");
    lines.push(`*Order Total: ${formatPrice(subtotal)}*`);

    if (subtotal >= cfg.freeShippingThreshold) {
      lines.push(`(Qualifies for complimentary delivery)`);
    }

    const name = state.customerName.trim();
    const notes = state.customerNotes.trim();
    if (name || notes) {
      lines.push("");
      if (name) lines.push(`*Name:* ${name}`);
      if (notes) lines.push(`*Delivery City / Notes:* ${notes}`);
    }

    lines.push("");
    lines.push("Please confirm availability and next steps. Thank you!");

    return lines.join("\n");
  }

  function updateCartWhatsAppHref() {
    const checkoutLink = document.getElementById("cart-wa-checkout");
    if (!checkoutLink) return;
    if (state.cart.length === 0) {
      checkoutLink.href = buildWhatsAppUrl(window.STORE_CONFIG.whatsappDefaultGreeting);
      checkoutLink.classList.add("opacity-50", "pointer-events-none");
    } else {
      checkoutLink.href = buildWhatsAppUrl(buildCartWhatsAppMessage());
      checkoutLink.classList.remove("opacity-50", "pointer-events-none");
    }
  }

  function renderCart() {
    const { count, subtotal } = getCartTotals();
    const cfg = window.STORE_CONFIG;

    // Header Badge
    const badge = document.getElementById("header-cart-badge");
    if (badge) {
      badge.textContent = String(count);
      badge.classList.toggle("hidden", count === 0);
    }

    // Drawer Count & Subtotal
    setText("cart-drawer-count", `${count} ${count === 1 ? "Item" : "Items"}`);
    setText("cart-subtotal", formatPrice(subtotal));

    // Free Shipping Progress Bar
    const shippingEl = document.getElementById("cart-shipping-bar");
    if (shippingEl) {
      if (count === 0) {
        shippingEl.classList.add("hidden");
      } else {
        shippingEl.classList.remove("hidden");
        const remaining = Math.max(0, cfg.freeShippingThreshold - subtotal);
        const pct = Math.min(100, Math.round((subtotal / cfg.freeShippingThreshold) * 100));
        const msg =
          remaining === 0
            ? "You've unlocked complimentary delivery."
            : `Add ${formatPrice(remaining)} more for complimentary delivery.`;
        shippingEl.innerHTML = `
          <p class="text-[11px] text-[#5C5852] mb-2">${escapeHtml(msg)}</p>
          <div class="w-full h-1.5 bg-[#E5E0D8] rounded-full overflow-hidden">
            <div class="h-full bg-[#B89B72] rounded-full transition-all duration-500" style="width: ${pct}%"></div>
          </div>
        `;
      }
    }

    // Cart Items Container
    const itemsContainer = document.getElementById("cart-items-list");
    const checkoutSection = document.getElementById("cart-checkout-footer");
    if (itemsContainer) {
      if (state.cart.length === 0) {
        itemsContainer.innerHTML = `
          <div class="h-full flex flex-col items-center justify-center text-center py-14 px-6">
            <div class="w-14 h-14 rounded-full bg-[#F2EFE9] flex items-center justify-center mb-4 text-[#B89B72]">
              <i data-lucide="shopping-bag" class="w-6 h-6"></i>
            </div>
            <p class="font-serif-luxury text-2xl text-[#141414]">Your bag is empty</p>
            <p class="text-xs text-[#5C5852] mt-2 max-w-[240px] leading-relaxed">Explore our small-batch extraits and eau de parfum compositions to begin.</p>
            <button type="button" data-close-cart class="mt-6 px-6 py-2.5 btn-outline-luxury text-[11px] uppercase tracking-[0.16em] rounded-full cursor-pointer">Browse Fragrances</button>
          </div>
        `;
        if (checkoutSection) checkoutSection.classList.add("hidden");
      } else {
        if (checkoutSection) checkoutSection.classList.remove("hidden");
        itemsContainer.innerHTML = state.cart
          .map(
            (item) => `
            <div class="flex gap-3.5 p-3 my-2.5 rounded-2xl bg-[#F2EFE9]/55 hairline">
              <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="w-16 h-20 object-cover rounded-xl bg-[#F2EFE9] shrink-0" />
              <div class="flex-1 min-w-0 flex flex-col justify-between">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <h4 class="font-serif-luxury text-base text-[#141414] leading-tight">${escapeHtml(item.name)}</h4>
                    <p class="text-[11px] text-[#5C5852] mt-0.5">${escapeHtml(item.size)} · ${formatPrice(item.price)}</p>
                  </div>
                  <button type="button" data-remove-cart="${escapeHtml(item.key)}" aria-label="Remove item" class="w-6 h-6 rounded-full hover:bg-[#FAF9F6] flex items-center justify-center text-[#8C857B] hover:text-[#141414] cursor-pointer">
                    <i data-lucide="x" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
                <div class="flex items-center justify-between mt-3">
                  <div class="inline-flex items-center hairline rounded-full bg-[#FAF9F6] px-0.5">
                    <button type="button" data-cart-dec="${escapeHtml(item.key)}" aria-label="Decrease quantity" class="w-7 h-7 rounded-full flex items-center justify-center text-xs text-[#141414] hover:bg-[#F2EFE9] cursor-pointer">−</button>
                    <span class="w-6 text-center text-xs font-medium">${item.qty}</span>
                    <button type="button" data-cart-inc="${escapeHtml(item.key)}" aria-label="Increase quantity" class="w-7 h-7 rounded-full flex items-center justify-center text-xs text-[#141414] hover:bg-[#F2EFE9] cursor-pointer">+</button>
                  </div>
                  <span class="text-xs font-medium text-[#141414]">${formatPrice(item.price * item.qty)}</span>
                </div>
              </div>
            </div>
          `
          )
          .join("");
      }
    }

    // Floating Mobile Bag Summary Bar
    const mobileBar = document.getElementById("mobile-bag-bar");
    const floatingWa = document.getElementById("floating-wa-link");
    if (mobileBar) {
      if (count > 0) {
        mobileBar.classList.remove("translate-y-24", "opacity-0", "pointer-events-none");
        setText("mobile-bag-count", `${count} ${count === 1 ? "item" : "items"}`);
        setText("mobile-bag-total", formatPrice(subtotal));
        if (floatingWa) floatingWa.style.bottom = "5.75rem";
      } else {
        mobileBar.classList.add("translate-y-24", "opacity-0", "pointer-events-none");
        if (floatingWa) floatingWa.style.bottom = "1.25rem";
      }
    }

    updateCartWhatsAppHref();
    refreshIcons();
  }

  // Wishlist Operations
  function toggleWishlist(productId) {
    const product = window.PRODUCTS.find((p) => p.id === productId);
    if (!product) return;

    const idx = state.wishlist.indexOf(productId);
    if (idx > -1) {
      state.wishlist.splice(idx, 1);
      showToast(`Removed ${product.name} from saved items`);
    } else {
      state.wishlist.push(productId);
      showToast(`Saved ${product.name} to wishlist`);
    }

    saveStorage(STORAGE_KEYS.WISHLIST, state.wishlist);
    renderProducts();
    renderWishlist();
    if (state.activeModalProductId === productId) {
      renderProductModal();
    }
  }

  function renderWishlist() {
    const count = state.wishlist.length;
    const badge = document.getElementById("header-wishlist-badge");
    if (badge) {
      badge.textContent = String(count);
      badge.classList.toggle("hidden", count === 0);
    }
    setText("wishlist-drawer-count", `${count} Saved`);

    const container = document.getElementById("wishlist-items-list");
    if (!container) return;

    if (count === 0) {
      container.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center text-center py-14 px-6">
          <div class="w-14 h-14 rounded-full bg-[#F2EFE9] flex items-center justify-center mb-4 text-[#B89B72]">
            <i data-lucide="heart" class="w-6 h-6"></i>
          </div>
          <p class="font-serif-luxury text-2xl text-[#141414]">No saved fragrances yet</p>
          <p class="text-xs text-[#5C5852] mt-2 max-w-[240px] leading-relaxed">Tap the heart icon on any composition to curate your personal scent wardrobe.</p>
        </div>
      `;
    } else {
      const items = state.wishlist
        .map((id) => window.PRODUCTS.find((p) => p.id === id))
        .filter(Boolean);

      container.innerHTML = items
        .map((p) => {
          const base = p.variants[0];
          return `
            <div class="flex gap-3.5 p-3 my-2.5 rounded-2xl bg-[#F2EFE9]/55 hairline">
              <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" data-open-modal="${escapeHtml(p.id)}" class="w-16 h-20 object-cover rounded-xl bg-[#F2EFE9] shrink-0 cursor-pointer" />
              <div class="flex-1 min-w-0 flex flex-col justify-between">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <button type="button" data-open-modal="${escapeHtml(p.id)}" class="text-left font-serif-luxury text-base text-[#141414] hover:text-[#B89B72] transition-colors cursor-pointer">${escapeHtml(p.name)}</button>
                    <p class="text-[11px] text-[#5C5852] mt-0.5">${formatPrice(base.price)} · ${escapeHtml(base.size)}</p>
                  </div>
                  <button type="button" data-toggle-wishlist="${escapeHtml(p.id)}" aria-label="Remove from wishlist" class="w-6 h-6 rounded-full hover:bg-[#FAF9F6] flex items-center justify-center text-[#8C857B] hover:text-[#141414] cursor-pointer">
                    <i data-lucide="x" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
                <div class="mt-3">
                  ${
                    p.inStock
                      ? `<button type="button" data-wishlist-to-bag="${escapeHtml(p.id)}" class="px-4 py-1.5 btn-obsidian text-[10px] uppercase tracking-[0.15em] rounded-full cursor-pointer">Add to Bag</button>`
                      : `<span class="text-[10px] uppercase tracking-[0.15em] text-[#8C5A4B]">Out of Stock</span>`
                  }
                </div>
              </div>
            </div>
          `;
        })
        .join("");
    }

    refreshIcons();
  }

  // Drawer helpers
  function openDrawer(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.add("open");
      document.body.style.overflow = "hidden";
    }
  }

  function closeDrawer(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove("open");
      document.body.style.overflow = "";
    }
  }

  function closeAllOverlays() {
    ["cart-drawer-backdrop", "wishlist-drawer-backdrop", "mobile-menu-backdrop", "mobile-filter-backdrop", "product-modal-backdrop"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.remove("open");
    });
    document.body.style.overflow = "";
    state.activeModalProductId = null;
  }

  // Copy order summary helper (with execCommand fallback)
  function copyOrderSummary() {
    if (state.cart.length === 0) return;
    const text = buildCartWhatsAppMessage();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast("Order summary copied to clipboard"))
        .catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast("Order summary copied to clipboard");
    } catch (_err) {
      showToast("Tap Order via WhatsApp to send directly");
    }
    document.body.removeChild(ta);
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  // Bind all event listeners
  function bindEvents() {
    // Sticky header scroll polish
    window.addEventListener(
      "scroll",
      () => {
        const header = document.getElementById("site-header");
        if (header) {
          header.classList.toggle("scrolled", window.scrollY > 24);
        }
        updateScrollProgress();
      },
      { passive: true }
    );

    // Search input
    const searchInput = document.getElementById("catalog-search");
    const clearSearchBtn = document.getElementById("clear-search-btn");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.searchQuery = e.target.value;
        if (clearSearchBtn) {
          clearSearchBtn.classList.toggle("hidden", !state.searchQuery.trim());
        }
        renderProducts();
      });
    }
    if (clearSearchBtn && searchInput) {
      clearSearchBtn.addEventListener("click", () => {
        searchInput.value = "";
        state.searchQuery = "";
        clearSearchBtn.classList.add("hidden");
        renderProducts();
      });
    }

    // Sort selects (desktop & mobile)
    const desktopSort = document.getElementById("catalog-sort");
    const mobileSort = document.getElementById("mobile-catalog-sort");
    const handleSort = (val) => {
      state.sortBy = val;
      if (desktopSort) desktopSort.value = val;
      if (mobileSort) mobileSort.value = val;
      renderFilters();
      renderProducts();
    };
    if (desktopSort) desktopSort.addEventListener("change", (e) => handleSort(e.target.value));
    if (mobileSort) mobileSort.addEventListener("change", (e) => handleSort(e.target.value));

    // Reset filters button
    const resetBtn = document.getElementById("reset-filters-btn");
    const mobileResetBtn = document.getElementById("mobile-reset-filters");
    const resetAllFilters = () => {
      state.searchQuery = "";
      state.activeCategory = "All";
      state.activeFamily = "All";
      state.sortBy = "featured";
      if (searchInput) searchInput.value = "";
      if (clearSearchBtn) clearSearchBtn.classList.add("hidden");
      if (desktopSort) desktopSort.value = "featured";
      if (mobileSort) mobileSort.value = "featured";
      renderFilters();
      renderProducts();
    };
    if (resetBtn) resetBtn.addEventListener("click", resetAllFilters);
    if (mobileResetBtn) mobileResetBtn.addEventListener("click", resetAllFilters);

    // Customer checkout inputs (keep WhatsApp href live-updated)
    const nameInput = document.getElementById("checkout-name");
    const notesInput = document.getElementById("checkout-notes");
    if (nameInput) {
      nameInput.addEventListener("input", (e) => {
        state.customerName = e.target.value;
        updateCartWhatsAppHref();
      });
    }
    if (notesInput) {
      notesInput.addEventListener("input", (e) => {
        state.customerNotes = e.target.value;
        updateCartWhatsAppHref();
      });
    }

    // Header & Drawer Triggers
    document.getElementById("open-cart-btn")?.addEventListener("click", () => openDrawer("cart-drawer-backdrop"));
    document.getElementById("mobile-bag-open-btn")?.addEventListener("click", () => openDrawer("cart-drawer-backdrop"));
    document.getElementById("open-wishlist-btn")?.addEventListener("click", () => openDrawer("wishlist-drawer-backdrop"));
    document.getElementById("open-mobile-menu-btn")?.addEventListener("click", () => openDrawer("mobile-menu-backdrop"));
    document.getElementById("open-mobile-filter-btn")?.addEventListener("click", () => openDrawer("mobile-filter-backdrop"));
    document.getElementById("mobile-apply-filters")?.addEventListener("click", () => closeDrawer("mobile-filter-backdrop"));
    document.getElementById("copy-order-btn")?.addEventListener("click", copyOrderSummary);

    // Modal Quantity & Add to Bag
    document.getElementById("modal-qty-dec")?.addEventListener("click", () => {
      if (state.activeModalQty > 1) {
        state.activeModalQty -= 1;
        renderProductModal();
      }
    });
    document.getElementById("modal-qty-inc")?.addEventListener("click", () => {
      if (state.activeModalQty < 10) {
        state.activeModalQty += 1;
        renderProductModal();
      }
    });
    document.getElementById("modal-add-to-bag")?.addEventListener("click", () => {
      if (!state.activeModalProductId) return;
      addToCart(state.activeModalProductId, state.activeModalVariantIndex, state.activeModalQty);
      closeProductModal();
      openDrawer("cart-drawer-backdrop");
    });
    document.getElementById("modal-wishlist-btn")?.addEventListener("click", () => {
      if (state.activeModalProductId) toggleWishlist(state.activeModalProductId);
    });

    // Global delegated click handler
    document.addEventListener("click", (e) => {
      const target = e.target;

      // Category pill
      const catBtn = target.closest("[data-category]");
      if (catBtn) {
        state.activeCategory = catBtn.getAttribute("data-category");
        renderFilters();
        renderProducts();
        return;
      }

      // Fragrance family pill
      const famBtn = target.closest("[data-family]");
      if (famBtn) {
        state.activeFamily = famBtn.getAttribute("data-family");
        renderFilters();
        renderProducts();
        return;
      }

      // Wishlist toggle
      const wishBtn = target.closest("[data-toggle-wishlist]");
      if (wishBtn) {
        e.stopPropagation();
        toggleWishlist(wishBtn.getAttribute("data-toggle-wishlist"));
        return;
      }

      // Quick Add on card
      const quickAdd = target.closest("[data-quick-add]");
      if (quickAdd) {
        e.stopPropagation();
        addToCart(quickAdd.getAttribute("data-quick-add"), 0, 1);
        return;
      }

      // Open product modal
      const modalTrigger = target.closest("[data-open-modal]");
      if (modalTrigger) {
        const id = modalTrigger.getAttribute("data-open-modal");
        closeDrawer("wishlist-drawer-backdrop");
        openProductModal(id);
        return;
      }

      // Modal variant selection
      const varBtn = target.closest("[data-select-variant]");
      if (varBtn) {
        state.activeModalVariantIndex = Number(varBtn.getAttribute("data-select-variant")) || 0;
        renderProductModal();
        return;
      }

      // Cart controls
      const cartInc = target.closest("[data-cart-inc]");
      if (cartInc) {
        updateCartQty(cartInc.getAttribute("data-cart-inc"), 1);
        return;
      }
      const cartDec = target.closest("[data-cart-dec]");
      if (cartDec) {
        updateCartQty(cartDec.getAttribute("data-cart-dec"), -1);
        return;
      }
      const cartRem = target.closest("[data-remove-cart]");
      if (cartRem) {
        removeCartItem(cartRem.getAttribute("data-remove-cart"));
        return;
      }

      // Move wishlist item to bag
      const wishToBag = target.closest("[data-wishlist-to-bag]");
      if (wishToBag) {
        addToCart(wishToBag.getAttribute("data-wishlist-to-bag"), 0, 1);
        return;
      }

      // Close triggers & backdrop clicks
      if (target.closest("[data-close-cart]") || target.id === "cart-drawer-backdrop") {
        closeDrawer("cart-drawer-backdrop");
        return;
      }
      if (target.closest("[data-close-wishlist]") || target.id === "wishlist-drawer-backdrop") {
        closeDrawer("wishlist-drawer-backdrop");
        return;
      }
      if (target.closest("[data-close-menu]") || target.id === "mobile-menu-backdrop") {
        closeDrawer("mobile-menu-backdrop");
        return;
      }
      if (target.closest("[data-close-filter]") || target.id === "mobile-filter-backdrop") {
        closeDrawer("mobile-filter-backdrop");
        return;
      }
      if (target.closest("[data-close-modal]") || target.id === "product-modal-backdrop") {
        closeProductModal();
        return;
      }

      // Mobile menu nav link closes drawer
      if (target.closest("[data-mobile-nav]")) {
        closeDrawer("mobile-menu-backdrop");
      }
    });

    // Keyboard Escape closes overlays
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllOverlays();
    });
  }


  // ========================================================================
  // COMMERCIAL AD-STYLE MOTION REEL CONTROLLER (HERO CAMPAIGN)
  // ========================================================================
  let adCurrent = 0;
  let adTimer = null;
  let adPaused = false;
  const AD_DURATION_MS = 5500;

  function initAdReel() {
    const stage = document.getElementById("ad-reel-stage");
    const slides = Array.from(document.querySelectorAll("[data-ad-slide]"));
    const segs = Array.from(document.querySelectorAll("[data-ad-goto]"));
    const prevBtn = document.getElementById("ad-prev-btn");
    const nextBtn = document.getElementById("ad-next-btn");
    const pauseBtn = document.getElementById("ad-pause-btn");
    if (!stage || slides.length === 0) return;

    function goToSlide(idx) {
      adCurrent = (idx + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.classList.toggle("active", i === adCurrent);
      });
      segs.forEach((seg, i) => {
        seg.classList.remove("active", "completed");
        if (i < adCurrent) {
          seg.classList.add("completed");
        } else if (i === adCurrent) {
          void seg.offsetWidth;
          seg.classList.add("active");
        }
      });
      restartTimer();
    }

    function restartTimer() {
      if (adTimer) clearInterval(adTimer);
      if (!adPaused) {
        adTimer = setInterval(() => {
          goToSlide(adCurrent + 1);
        }, AD_DURATION_MS);
      }
    }

    function togglePause() {
      adPaused = !adPaused;
      stage.classList.toggle("ad-reel-paused", adPaused);
      if (pauseBtn) {
        pauseBtn.innerHTML = adPaused
          ? '<i data-lucide="play" class="w-3.5 h-3.5"></i>'
          : '<i data-lucide="pause" class="w-3.5 h-3.5"></i>';
        refreshIcons();
      }
      restartTimer();
    }

    prevBtn?.addEventListener("click", () => goToSlide(adCurrent - 1));
    nextBtn?.addEventListener("click", () => goToSlide(adCurrent + 1));
    pauseBtn?.addEventListener("click", togglePause);
    segs.forEach((seg) => {
      seg.addEventListener("click", () => {
        const idx = Number(seg.getAttribute("data-ad-goto")) || 0;
        goToSlide(idx);
      });
    });

    goToSlide(0);
  }

  function initCampaignVideo() {
    const video = document.getElementById("campaign-video");
    if (!video || video.dataset.kadarBound === "1") return;
    video.dataset.kadarBound = "1";
    const centerPlay = document.getElementById("campaign-center-play");
    const tapOverlay = document.getElementById("campaign-tap-overlay");
    const controls = document.getElementById("campaign-controls");
    const muteBtn = document.getElementById("campaign-mute-btn");
    const playBtn = document.getElementById("campaign-play-btn");

    // Strictly manual inline playback (no autoplay on load or scroll)
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "true");
    video.controls = false;
    video.removeAttribute("controls");
    video.pause();

    function syncMuteUI() {
      if (!muteBtn) return;
      if (video.muted) {
        muteBtn.innerHTML = '<i data-lucide="volume-x" class="w-3.5 h-3.5 text-[#D8C09B]"></i><span id="campaign-mute-label">Unmute</span>';
        muteBtn.setAttribute("aria-label", "Unmute campaign video");
      } else {
        muteBtn.innerHTML = '<i data-lucide="volume-2" class="w-3.5 h-3.5 text-[#D8C09B]"></i><span id="campaign-mute-label">Mute</span>';
        muteBtn.setAttribute("aria-label", "Mute campaign video");
      }
      refreshIcons();
    }

    function syncPlayUI() {
      if (!playBtn) return;
      playBtn.innerHTML = video.paused
        ? '<i data-lucide="play" class="w-3.5 h-3.5"></i>'
        : '<i data-lucide="pause" class="w-3.5 h-3.5"></i>';
      playBtn.setAttribute("aria-label", video.paused ? "Play campaign video" : "Pause campaign video");
      refreshIcons();
    }

    function showPlayingState() {
      centerPlay?.classList.add("hidden");
      tapOverlay?.classList.remove("hidden");
      controls?.classList.remove("hidden");
      syncMuteUI();
      syncPlayUI();
    }

    function showPosterState() {
      centerPlay?.classList.remove("hidden");
      tapOverlay?.classList.add("hidden");
      controls?.classList.add("hidden");
      syncPlayUI();
    }

    function startManualPlayback() {
      // User explicitly clicked Play — start with sound on inline
      video.muted = false;
      video.controls = false;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => showPlayingState())
          .catch(() => {
            video.muted = true;
            video.play().finally(() => showPlayingState());
          });
      } else {
        showPlayingState();
      }
    }

    centerPlay?.addEventListener("click", (e) => {
      e.stopPropagation();
      startManualPlayback();
    });

    function togglePlayPause(e) {
      e.stopPropagation();
      if (video.paused) {
        video.play().then(() => showPlayingState()).catch(() => {});
      } else {
        video.pause();
        showPosterState();
      }
    }

    playBtn?.addEventListener("click", togglePlayPause);
    tapOverlay?.addEventListener("click", togglePlayPause);

    muteBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      video.muted = !video.muted;
      syncMuteUI();
    });

    video.addEventListener("ended", () => {
      video.currentTime = 0;
      showPosterState();
    });
    video.addEventListener("play", syncPlayUI);
    video.addEventListener("pause", syncPlayUI);
    video.addEventListener("volumechange", syncMuteUI);
  }

  function updateScrollProgress() {
    const bar = document.getElementById("scroll-progress-bar");
    if (!bar) return;
    const doc = document.documentElement;
    const scrollMax = doc.scrollHeight - window.innerHeight;
    const pct = scrollMax > 0 ? Math.min(100, Math.max(0, (window.scrollY / scrollMax) * 100)) : 0;
    bar.style.width = `${pct}%`;
  }

  // Initialize Storefront
  function init() {
    state.cart = loadStorage(STORAGE_KEYS.CART, []);
    state.wishlist = loadStorage(STORAGE_KEYS.WISHLIST, []);

    hydrateBrandContent();
    renderFilters();
    renderProducts();
    renderCart();
    renderWishlist();
    bindEvents();
    refreshIcons();
    initAdReel();
    initCampaignVideo();
    updateScrollProgress();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
