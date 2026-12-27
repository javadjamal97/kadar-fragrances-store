"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Heart,
  Instagram,
  Menu,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { CartItem, Product, StoreSettings } from "@/lib/types";
import {
  buildWhatsAppUrl,
  formatPrice,
  getStartingPrice,
} from "@/lib/format";

interface StorefrontClientProps {
  settings: StoreSettings;
  products: Product[];
  categories: string[];
  families: string[];
}

const CART_KEY = "kadar_fragrances_cart_v2";
const WISHLIST_KEY = "kadar_fragrances_wishlist_v2";

function trackEvent(
  event_type: "product_view" | "add_to_cart" | "whatsapp_enquiry" | "checkout_started",
  product_id?: string | null,
  metadata?: Record<string, unknown>
) {
  try {
    void fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event_type, product_id: product_id ?? null, metadata }),
      keepalive: true,
    });
  } catch {
    // Non-blocking analytics
  }
}

export default function StorefrontClient({
  settings,
  products,
  categories,
  families,
}: StorefrontClientProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeFamily, setActiveFamily] = useState("All");
  const [sortBy, setSortBy] = useState("featured");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [bagOpen, setBagOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [activeVariantIdx, setActiveVariantIdx] = useState(0);
  const [activeQty, setActiveQty] = useState(1);

  // WhatsApp checkout form state
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerCity, setCustomerCity] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderCode: string;
    total: number;
    whatsappUrl: string;
  } | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const price = (amt: number) =>
    formatPrice(amt, settings.currency_symbol, settings.currency_locale);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
      const savedWish = localStorage.getItem(WISHLIST_KEY);
      if (savedWish) {
        const parsed = JSON.parse(savedWish);
        if (Array.isArray(parsed)) setWishlist(parsed);
      }
    } catch {
      // Ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist, hydrated]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (activeCategory !== "All" && p.category !== activeCategory) return false;
      if (activeFamily !== "All" && p.family !== activeFamily) return false;
      if (q) {
        const haystack = [
          p.name,
          p.subtitle,
          p.category,
          p.family,
          p.short_notes,
          p.description,
          ...(p.pyramid?.top || []),
          ...(p.pyramid?.heart || []),
          ...(p.pyramid?.base || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      list.sort(
        (a, b) =>
          getStartingPrice(a.product_variants) -
          getStartingPrice(b.product_variants)
      );
    } else if (sortBy === "price-desc") {
      list.sort(
        (a, b) =>
          getStartingPrice(b.product_variants) -
          getStartingPrice(a.product_variants)
      );
    } else if (sortBy === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      list.sort((a, b) => a.featured_order - b.featured_order);
    }
    return list;
  }, [products, searchQuery, activeCategory, activeFamily, sortBy]);

  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const bagSubtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const shippingFee =
    bagSubtotal === 0 || bagSubtotal >= settings.free_shipping_threshold
      ? 0
      : settings.flat_shipping_fee;
  const bagTotal = bagSubtotal + shippingFee;
  const remainingForFree = Math.max(
    0,
    settings.free_shipping_threshold - bagSubtotal
  );

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlist.includes(p.id)),
    [products, wishlist]
  );

  function toggleWishlist(productId: string, name: string) {
    setWishlist((prev) => {
      if (prev.includes(productId)) {
        notify(`Removed ${name} from wishlist`);
        return prev.filter((id) => id !== productId);
      }
      notify(`Saved ${name} to wishlist`);
      return [...prev, productId];
    });
  }

  function addToCart(product: Product, variantIdx = 0, qty = 1) {
    const variant = product.product_variants[variantIdx];
    if (!variant || !product.in_stock) return;

    setConfirmedOrder(null);
    setCart((prev) => {
      const existing = prev.find((i) => i.variantId === variant.id);
      if (existing) {
        return prev.map((i) =>
          i.variantId === variant.id
            ? { ...i, quantity: Math.min(50, i.quantity + qty) }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: variant.id,
          name: product.name,
          size: variant.size,
          price: variant.price,
          imageUrl: product.image_url,
          quantity: qty,
        },
      ];
    });

    trackEvent("add_to_cart", product.id, { size: variant.size, qty });
    notify(`Added ${product.name} (${variant.size}) to bag`);
  }

  function updateCartQty(variantId: string, delta: number) {
    setConfirmedOrder(null);
    setCart((prev) =>
      prev
        .map((i) =>
          i.variantId === variantId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  }

  function removeFromCart(variantId: string) {
    setConfirmedOrder(null);
    setCart((prev) => prev.filter((i) => i.variantId !== variantId));
  }

  function openProductModal(product: Product) {
    setActiveProduct(product);
    setActiveVariantIdx(0);
    setActiveQty(1);
    trackEvent("product_view", product.id);
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCheckoutError(null);
    if (cart.length === 0) return;

    if (!customerName.trim()) {
      setCheckoutError("Please enter your name so we can prepare your order.");
      const nameInput = document.getElementById("checkout-name-input");
      if (nameInput) nameInput.focus();
      return;
    }

    setCheckoutBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerCity: customerCity.trim(),
          customerAddress: customerAddress.trim(),
          customerNotes: customerNotes.trim(),
          source: "whatsapp_checkout",
          items: cart.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || "Could not create order. Please try again.");
        setCheckoutBusy(false);
        return;
      }

      setConfirmedOrder({
        orderCode: data.orderCode,
        total: data.total,
        whatsappUrl: data.whatsappUrl,
      });
      setCart([]);
      notify(`Order ${data.orderCode} saved! Opening WhatsApp…`);

      // Mobile browsers (especially iOS Safari) block window.open after async fetch;
      // direct navigation opens WhatsApp app reliably without popup blockers.
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      if (isMobile) {
        setTimeout(() => {
          window.location.assign(data.whatsappUrl);
        }, 120);
      } else {
        window.open(data.whatsappUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      setCheckoutError("Network error. Please try again.");
    } finally {
      setCheckoutBusy(false);
    }
  }

  const defaultWaUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    settings.whatsapp_default_greeting
  );

  const selectedVariant = activeProduct?.product_variants[activeVariantIdx];

  return (
    <div id="top" className="min-h-screen bg-[#FAF9F6] text-[#141414]">
      {/* Top Announcement Bar */}
      <div className="bg-[#141414] text-[#FAF9F6] text-[10px] sm:text-[11px] tracking-[0.14em] sm:tracking-[0.18em] leading-relaxed uppercase text-center py-2.5 px-4">
        <p>{settings.announcement_text}</p>
      </div>

      {/* Floating Glassmorphic Pill Header */}
      <div className="sticky top-3 z-40 px-3 sm:px-6 lg:px-10">
        <header
          className={`header-pill max-w-7xl mx-auto rounded-full px-3 sm:px-6 h-14 sm:h-16 grid grid-cols-[auto_1fr_auto] md:grid-cols-3 items-center gap-2 ${
            scrolled ? "scrolled" : ""
          }`}
        >
          <div className="flex items-center justify-start gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#141414] hover:bg-[#F2EFE9] transition-colors"
            >
              <Menu className="w-[18px] h-[18px]" />
            </button>
            <nav className="hidden md:flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] text-[#5C5852]">
              <a
                href="#collection"
                className="px-3.5 py-1.5 rounded-full hover:bg-[#F2EFE9] hover:text-[#141414] transition-colors"
              >
                Collection
              </a>
              <a
                href="#craft"
                className="px-3.5 py-1.5 rounded-full hover:bg-[#F2EFE9] hover:text-[#141414] transition-colors"
              >
                Our Promise
              </a>
              <a
                href="#concierge"
                className="px-3.5 py-1.5 rounded-full hover:bg-[#F2EFE9] hover:text-[#141414] transition-colors"
              >
                Concierge
              </a>
            </nav>
          </div>

          <a
            href="#top"
            className="inline-flex items-center justify-center gap-2 sm:gap-2.5 justify-self-center min-w-0"
          >
            <img
              src="/assets/images/kadar-logo.png"
              alt="Kadar Fragrances Crest"
              className="w-7 h-7 sm:w-9 sm:h-9 rounded-full shrink-0 shadow-sm object-cover"
            />
            <span className="font-serif-luxury text-[14px] sm:text-xl lg:text-2xl tracking-[0.14em] sm:tracking-[0.22em] text-[#141414] whitespace-nowrap leading-none">
              {settings.brand_name}
            </span>
          </a>

          <div className="flex items-center justify-end gap-1 sm:gap-2">
            <a
              href={
                settings.social_links.find((s) =>
                  s.url.toLowerCase().includes("instagram")
                )?.url || "https://www.instagram.com/"
              }
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="hidden sm:inline-flex w-9 h-9 rounded-full items-center justify-center text-[#141414] hover:bg-[#F2EFE9] hover:text-[#B89B72] transition-colors"
            >
              <Instagram className="w-[17px] h-[17px]" />
            </a>

            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label="Open wishlist"
              className="relative w-9 h-9 rounded-full flex items-center justify-center text-[#141414] hover:bg-[#F2EFE9] transition-colors"
            >
              <Heart className="w-[17px] h-[17px]" />
              {wishlist.length > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B89B72] text-[#FAF9F6] text-[9px] font-semibold flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              aria-label="Open shopping bag"
              className="relative h-9 px-3 rounded-full bg-[#141414] text-[#FAF9F6] flex items-center gap-1.5 hover:bg-[#B89B72] transition-colors"
            >
              <ShoppingBag className="w-[15px] h-[15px]" />
              <span className="text-[11px] font-medium tabular-nums">
                {bagCount}
              </span>
            </button>
          </div>
        </header>
      </div>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 sm:pt-12 pb-12 sm:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F2EFE9] border border-[#141414]/5 text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#9A7F58] font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              {settings.hero_eyebrow}
            </p>
            <h1 className="font-serif-luxury text-4xl sm:text-5xl lg:text-6xl xl:text-[68px] leading-[1.03] tracking-tight text-[#141414]">
              {settings.hero_headline}
            </h1>
            <p className="text-[#5C5852] text-sm sm:text-base leading-relaxed max-w-xl">
              {settings.hero_subheadline}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#collection"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#B89B72] transition-colors"
              >
                <span>{settings.hero_cta_primary}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
              <a
                href="#craft"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#141414]/15 text-[#141414] text-xs uppercase tracking-[0.16em] font-medium hover:border-[#141414] transition-colors"
              >
                {settings.hero_cta_secondary}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-[2.25rem] overflow-hidden bg-[#F2EFE9] shadow-[0_24px_60px_-20px_rgba(20,20,20,0.16)] aspect-[4/3] sm:aspect-[5/4]">
              <img
                src={settings.hero_image_url}
                alt={settings.hero_image_alt}
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 glass-surface rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#9A7F58]">
                    {settings.brand_tagline}
                  </p>
                  <p className="font-serif-luxury text-lg sm:text-xl text-[#141414] leading-tight">
                    Direct WhatsApp Ordering · Free Shipping above{" "}
                    {price(settings.free_shipping_threshold)}
                  </p>
                </div>
                <a
                  href={defaultWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("whatsapp_enquiry")}
                  className="shrink-0 w-10 h-10 rounded-full bg-[#141414] text-[#FAF9F6] flex items-center justify-center hover:bg-[#25D366] transition-colors"
                  aria-label="Chat on WhatsApp"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Campaign Video Showcase */}
      {settings.campaign_video_url && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pb-16 sm:pb-20">
          <div className="rounded-[2.25rem] overflow-hidden bg-[#141414] shadow-[0_24px_60px_-20px_rgba(20,20,20,0.22)] relative aspect-video max-h-[520px] w-full">
            <video
              controls
              playsInline
              preload="metadata"
              poster={settings.campaign_poster_url || undefined}
              className="w-full h-full object-cover"
            >
              <source src={settings.campaign_video_url} type="video/mp4" />
            </video>
          </div>
        </section>
      )}

      {/* Collection Section */}
      <section
        id="collection"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-16 scroll-mt-24"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#9A7F58] mb-2">
              The Collection
            </p>
            <h2 className="font-serif-luxury text-3xl sm:text-5xl text-[#141414]">
              Signature Fragrances
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#5C5852] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search scent, notes…"
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#141414]/10 text-sm focus:outline-none focus:border-[#B89B72]"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className="px-4 py-2.5 rounded-full bg-white border border-[#141414]/10 text-xs uppercase tracking-[0.14em] text-[#141414] focus:outline-none focus:border-[#B89B72]"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Filter Rails */}
        <div className="space-y-3 mb-10">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`pill-btn shrink-0 px-4 py-2 rounded-full text-xs uppercase tracking-[0.14em] font-medium ${
                  activeCategory === cat ? "active" : ""
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 bg-[#F2EFE9]/70 p-1.5 rounded-full w-fit max-w-full">
            {families.map((fam) => (
              <button
                key={fam}
                type="button"
                onClick={() => setActiveFamily(fam)}
                className={`family-pill shrink-0 px-3.5 py-1.5 rounded-full text-[11px] uppercase tracking-[0.14em] font-medium ${
                  activeFamily === fam ? "active" : ""
                }`}
              >
                {fam === "All" ? "All Notes" : fam}
              </button>
            ))}
          </div>
        </div>

        {/* Products Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 rounded-[2rem] bg-[#F2EFE9]/60 border border-[#141414]/5">
            <p className="font-serif-luxury text-2xl text-[#141414] mb-2">
              No fragrances match your search
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("All");
                setActiveFamily("All");
              }}
              className="mt-2 px-5 py-2.5 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.15em]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredProducts.map((product) => {
              const firstVariant = product.product_variants[0];
              const isWished = wishlist.includes(product.id);
              const startingPrice = getStartingPrice(product.product_variants);
              const comparePrice = firstVariant?.compare_at_price;

              return (
                <article
                  key={product.id}
                  className="product-card group bg-white border border-[#141414]/6 p-4 flex flex-col shadow-[0_12px_36px_-18px_rgba(20,20,20,0.12)]"
                >
                  <div
                    className="relative rounded-[1.5rem] overflow-hidden bg-[#F2EFE9] aspect-[4/5] cursor-pointer"
                    onClick={() => openProductModal(product)}
                    style={{
                      boxShadow: `0 18px 40px -20px rgba(${product.aura_rgb}, 0.55)`,
                    }}
                  >
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="product-img w-full h-full object-cover"
                    />

                    {/* Top badges */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      {!product.in_stock ? (
                        <span className="px-3 py-1 rounded-full bg-[#141414]/85 text-[#FAF9F6] text-[10px] uppercase tracking-[0.14em] font-medium">
                          Out of Stock
                        </span>
                      ) : product.badge ? (
                        <span className="px-3 py-1 rounded-full glass-surface text-[#141414] text-[10px] uppercase tracking-[0.14em] font-medium">
                          {product.badge}
                        </span>
                      ) : (
                        <span />
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWishlist(product.id, product.name);
                        }}
                        aria-label={`Save ${product.name}`}
                        className="w-9 h-9 rounded-full glass-surface flex items-center justify-center text-[#141414] hover:scale-105 transition-transform"
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            isWished ? "fill-[#B89B72] text-[#B89B72]" : ""
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="pt-4 px-1 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className="cursor-pointer"
                        onClick={() => openProductModal(product)}
                      >
                        <p className="text-[10px] uppercase tracking-[0.16em] text-[#9A7F58]">
                          {product.category} · {product.family}
                        </p>
                        <h3 className="font-serif-luxury text-2xl text-[#141414] leading-tight mt-0.5">
                          {product.name}
                        </h3>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-base font-semibold text-[#141414] tabular-nums">
                          {product.product_variants.length > 1 ? "From " : ""}
                          {price(startingPrice)}
                        </p>
                        {comparePrice && comparePrice > startingPrice && (
                          <p className="text-xs text-[#5C5852] line-through tabular-nums">
                            {price(comparePrice)}
                          </p>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-[#5C5852] mt-2 line-clamp-1">
                      {product.short_notes || product.subtitle}
                    </p>

                    <div className="mt-4 pt-3 border-t border-[#141414]/6 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openProductModal(product)}
                        className="flex-1 py-2.5 rounded-full border border-[#141414]/15 text-[11px] uppercase tracking-[0.14em] font-medium hover:border-[#141414] transition-colors"
                      >
                        Notes & Sizes
                      </button>
                      <button
                        type="button"
                        disabled={!product.in_stock || !firstVariant}
                        onClick={() => addToCart(product, 0, 1)}
                        className="flex-1 py-2.5 rounded-full bg-[#141414] text-[#FAF9F6] text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-[#B89B72] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {product.in_stock ? "Add to Bag" : "Sold Out"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Our Promise / Craft Section */}
      <section
        id="craft"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20 scroll-mt-24"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center bg-[#F2EFE9]/70 rounded-[2.5rem] p-5 sm:p-10 lg:p-12 border border-[#141414]/5">
          <div className="lg:col-span-5">
            <div className="rounded-[2rem] overflow-hidden aspect-[4/5] bg-white shadow-sm">
              <img
                src={settings.craft_image_url}
                alt={settings.craft_image_alt}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#9A7F58]">
              {settings.craft_eyebrow}
            </p>
            <h2 className="font-serif-luxury text-3xl sm:text-5xl text-[#141414] leading-[1.08]">
              {settings.craft_headline}
            </h2>
            <p className="text-[#141414]/85 text-sm sm:text-base leading-relaxed">
              {settings.craft_lead}
            </p>
            <p className="text-[#5C5852] text-sm leading-relaxed">
              {settings.craft_body}
            </p>

            <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-3">
              {settings.craft_pillars.map((pillar, idx) => (
                <div
                  key={idx}
                  className="pillar-card p-3 sm:p-5 rounded-[1.25rem] sm:rounded-[1.5rem] text-center sm:text-left"
                >
                  <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.14em] text-[#9A7F58]">
                    {pillar.label}
                  </p>
                  <p className="font-serif-luxury text-lg sm:text-2xl text-[#141414] mt-1 leading-tight">
                    {pillar.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer / Concierge */}
      <footer
        id="concierge"
        className="border-t border-[#141414]/8 bg-white/70 mt-10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/images/kadar-logo.png"
                alt="Kadar Logo"
                className="w-8 h-8 rounded-full"
              />
              <span className="font-serif-luxury text-xl tracking-[0.18em]">
                {settings.brand_name}
              </span>
            </div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#9A7F58]">
              {settings.brand_tagline}
            </p>
            <p className="text-xs text-[#5C5852] leading-relaxed">
              {settings.contact_address}
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#9A7F58]">
              WhatsApp Concierge
            </p>
            <a
              href={defaultWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("whatsapp_enquiry")}
              className="block font-serif-luxury text-2xl text-[#141414] hover:text-[#B89B72] transition-colors"
            >
              {settings.contact_phone_display}
            </a>
            <p className="text-xs text-[#5C5852]">{settings.contact_hours}</p>
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#9A7F58]">
              Links
            </p>
            <div className="flex flex-col gap-2">
              {settings.social_links.map((s, idx) => (
                <a
                  key={idx}
                  href={s.url}
                  target={s.url.startsWith("http") ? "_blank" : undefined}
                  rel={
                    s.url.startsWith("http") ? "noopener noreferrer" : undefined
                  }
                  className="text-xs uppercase tracking-[0.14em] text-[#5C5852] hover:text-[#141414] transition-colors"
                >
                  {s.label}
                </a>
              ))}
              <Link
                href="/admin"
                className="text-xs uppercase tracking-[0.14em] text-[#9A7F58] hover:text-[#141414] transition-colors pt-1"
              >
                Admin Panel →
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t border-[#141414]/6 py-5 px-4 text-center text-[11px] text-[#5C5852] tracking-[0.1em]">
          © {new Date().getFullYear()} {settings.brand_name}. All rights reserved.
        </div>
      </footer>

      {/* Floating WhatsApp Button */}
      <a
        href={defaultWaUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent("whatsapp_enquiry")}
        aria-label="Order on WhatsApp"
        className="floating-wa fixed bottom-5 right-5 z-30 h-12 px-4 rounded-full bg-[#141414] text-[#FAF9F6] flex items-center gap-2 text-xs uppercase tracking-[0.14em] font-medium"
      >
        <MessageCircle className="w-4 h-4" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#141414]/45 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative bg-[#FAF9F6] w-72 max-w-[85vw] h-full p-6 flex flex-col gap-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="font-serif-luxury text-xl tracking-[0.16em]">
                {settings.brand_name}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F2EFE9] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex flex-col gap-3 text-sm uppercase tracking-[0.16em]">
              <a
                href="#collection"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 border-b border-[#141414]/8"
              >
                Collection
              </a>
              <a
                href="#craft"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 border-b border-[#141414]/8"
              >
                Our Promise
              </a>
              <a
                href="#concierge"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 border-b border-[#141414]/8"
              >
                Concierge
              </a>
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-[#9A7F58]"
              >
                Admin Panel
              </Link>
            </nav>
          </div>
        </div>
      )}

      {/* Product Detail Modal */}
      {activeProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <div
            className="fixed inset-0 bg-[#141414]/55 backdrop-blur-sm"
            onClick={() => setActiveProduct(null)}
          />
          <div className="animate-modal-in relative bg-[#FAF9F6] rounded-[2rem] max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl grid grid-cols-1 md:grid-cols-2">
            <button
              type="button"
              onClick={() => setActiveProduct(null)}
              aria-label="Close modal"
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full glass-surface flex items-center justify-center text-[#141414] hover:bg-white"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="bg-[#F2EFE9] aspect-square md:aspect-auto">
              <img
                src={activeProduct.image_url}
                alt={activeProduct.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8 flex flex-col gap-5">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7F58]">
                  {activeProduct.category} · {activeProduct.family}
                  {activeProduct.badge ? ` · ${activeProduct.badge}` : ""}
                </p>
                <h3 className="font-serif-luxury text-3xl sm:text-4xl text-[#141414] mt-1">
                  {activeProduct.name}
                </h3>
                <p className="text-xs text-[#5C5852] mt-1">
                  {activeProduct.subtitle}
                </p>
              </div>

              <p className="text-sm text-[#5C5852] leading-relaxed">
                {activeProduct.description}
              </p>

              {/* Size selector */}
              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7F58]">
                  Select Size
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeProduct.product_variants.map((v, idx) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setActiveVariantIdx(idx)}
                      className={`px-4 py-2 rounded-full text-xs font-medium border transition-all ${
                        activeVariantIdx === idx
                          ? "bg-[#141414] text-[#FAF9F6] border-[#141414]"
                          : "bg-white text-[#141414] border-[#141414]/15 hover:border-[#141414]"
                      }`}
                    >
                      {v.size} — {price(v.price)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scent Pyramid */}
              {(activeProduct.pyramid?.top?.length > 0 ||
                activeProduct.pyramid?.heart?.length > 0 ||
                activeProduct.pyramid?.base?.length > 0) && (
                <div className="space-y-2.5 bg-[#F2EFE9]/70 rounded-2xl p-4">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7F58]">
                    Scent Pyramid
                  </p>
                  {activeProduct.pyramid.top?.length > 0 && (
                    <div className="text-xs">
                      <span className="font-semibold text-[#141414]">Top: </span>
                      <span className="text-[#5C5852]">
                        {activeProduct.pyramid.top.join(" · ")}
                      </span>
                    </div>
                  )}
                  {activeProduct.pyramid.heart?.length > 0 && (
                    <div className="text-xs">
                      <span className="font-semibold text-[#141414]">
                        Heart:{" "}
                      </span>
                      <span className="text-[#5C5852]">
                        {activeProduct.pyramid.heart.join(" · ")}
                      </span>
                    </div>
                  )}
                  {activeProduct.pyramid.base?.length > 0 && (
                    <div className="text-xs">
                      <span className="font-semibold text-[#141414]">Base: </span>
                      <span className="text-[#5C5852]">
                        {activeProduct.pyramid.base.join(" · ")}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-6 text-xs text-[#5C5852]">
                <span>
                  <strong className="text-[#141414]">Longevity:</strong>{" "}
                  {activeProduct.longevity}
                </span>
                <span>
                  <strong className="text-[#141414]">Sillage:</strong>{" "}
                  {activeProduct.sillage}
                </span>
              </div>

              <div className="mt-auto pt-3 flex flex-col gap-2.5">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center border border-[#141414]/15 rounded-full bg-white">
                    <button
                      type="button"
                      onClick={() => setActiveQty((q) => Math.max(1, q - 1))}
                      className="w-9 h-10 flex items-center justify-center"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-medium tabular-nums">
                      {activeQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveQty((q) => Math.min(20, q + 1))}
                      className="w-9 h-10 flex items-center justify-center"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!activeProduct.in_stock || !selectedVariant}
                    onClick={() => {
                      addToCart(activeProduct, activeVariantIdx, activeQty);
                      setActiveProduct(null);
                      setBagOpen(true);
                    }}
                    className="flex-1 py-3 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#B89B72] transition-colors disabled:opacity-40"
                  >
                    {activeProduct.in_stock && selectedVariant
                      ? `Add · ${price(selectedVariant.price * activeQty)}`
                      : "Out of Stock"}
                  </button>
                </div>

                {selectedVariant && (
                  <a
                    href={buildWhatsAppUrl(
                      settings.whatsapp_number,
                      `Hello ${settings.brand_name}, I would like to enquire about ${activeProduct.name} (${selectedVariant.size} - ${price(
                        selectedVariant.price
                      )}).`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackEvent("whatsapp_enquiry", activeProduct.id, {
                        size: selectedVariant.size,
                      })
                    }
                    className="w-full py-2.5 rounded-full border border-[#141414]/15 text-[#141414] text-xs uppercase tracking-[0.15em] font-medium flex items-center justify-center gap-2 hover:bg-[#25D366] hover:text-white hover:border-[#25D366] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Enquire on WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Shopping Bag & WhatsApp Checkout Drawer */}
      {bagOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#141414]/45 backdrop-blur-sm"
            onClick={() => setBagOpen(false)}
          />
          <aside className="animate-drawer-right relative bg-[#FAF9F6] w-full max-w-md h-full shadow-2xl flex flex-col">
            <div className="px-6 py-5 border-b border-[#141414]/8 flex items-center justify-between">
              <div>
                <h3 className="font-serif-luxury text-2xl text-[#141414]">
                  Your Bag ({bagCount})
                </h3>
                {bagSubtotal > 0 && (
                  <p className="text-[11px] text-[#9A7F58] mt-0.5">
                    {remainingForFree === 0
                      ? "You unlocked FREE shipping!"
                      : `Add ${price(remainingForFree)} more for free shipping`}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                className="w-9 h-9 rounded-full bg-[#F2EFE9] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {confirmedOrder ? (
                <div className="rounded-3xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <p className="text-xs uppercase tracking-[0.18em] text-emerald-700 font-semibold">
                    Order Saved
                  </p>
                  <p className="font-serif-luxury text-3xl text-[#141414]">
                    {confirmedOrder.orderCode}
                  </p>
                  <p className="text-xs text-[#5C5852]">
                    Total: <strong>{price(confirmedOrder.total)}</strong>. Finish
                    sending your order message on WhatsApp:
                  </p>
                  <a
                    href={confirmedOrder.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-full bg-[#25D366] text-white text-xs uppercase tracking-[0.16em] font-semibold"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Open WhatsApp Now
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : cart.length === 0 ? (
                <div className="text-center py-16 text-[#5C5852]">
                  <ShoppingBag className="w-8 h-8 mx-auto mb-3 opacity-35" />
                  <p className="font-serif-luxury text-xl text-[#141414]">
                    Your bag is empty
                  </p>
                  <p className="text-xs mt-1">
                    Explore our collection and add your favorite scent.
                  </p>
                </div>
              ) : (
                <>
                  {cart.map((item) => (
                    <div
                      key={item.variantId}
                      className="flex gap-3 bg-white rounded-2xl p-3 border border-[#141414]/6"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-16 h-20 rounded-xl object-cover bg-[#F2EFE9]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-serif-luxury text-lg leading-tight">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-[#5C5852]">
                              {item.size} · {price(item.price)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.variantId)}
                            className="text-[#5C5852] hover:text-rose-600"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#141414]/12 rounded-full">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.variantId, -1)}
                              className="w-7 h-7 flex items-center justify-center"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-7 text-center text-xs tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.variantId, 1)}
                              className="w-7 h-7 flex items-center justify-center"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold tabular-nums">
                            {price(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Customer details form */}
                  <form
                    id="wa-checkout-form"
                    onSubmit={handleCheckoutSubmit}
                    className="space-y-2.5 pt-3 border-t border-[#141414]/8"
                  >
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7F58]">
                      Your Details (for Order ID)
                    </p>
                    <input
                      id="checkout-name-input"
                      type="text"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (checkoutError) setCheckoutError(null);
                      }}
                      placeholder="Full Name *"
                      autoComplete="name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm focus:outline-none focus:border-[#B89B72]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="Phone (optional)"
                        autoComplete="tel"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm focus:outline-none focus:border-[#B89B72]"
                      />
                      <input
                        type="text"
                        value={customerCity}
                        onChange={(e) => setCustomerCity(e.target.value)}
                        placeholder="City (optional)"
                        autoComplete="address-level2"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm focus:outline-none focus:border-[#B89B72]"
                      />
                    </div>
                    <input
                      type="text"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder="Delivery Address (optional)"
                      autoComplete="street-address"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm focus:outline-none focus:border-[#B89B72]"
                    />
                    <input
                      type="text"
                      value={customerNotes}
                      onChange={(e) => setCustomerNotes(e.target.value)}
                      placeholder="Gift note / special request (optional)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm focus:outline-none focus:border-[#B89B72]"
                    />
                  </form>
                </>
              )}
            </div>

            {cart.length > 0 && !confirmedOrder && (
              <div className="p-6 border-t border-[#141414]/8 bg-white space-y-3">
                {checkoutError && (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    {checkoutError}
                  </p>
                )}
                <div className="space-y-1 text-xs text-[#5C5852]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{price(bagSubtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>{shippingFee === 0 ? "FREE" : price(shippingFee)}</span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-[#141414] pt-1">
                    <span>Total</span>
                    <span className="tabular-nums">{price(bagTotal)}</span>
                  </div>
                </div>
                <button
                  type="submit"
                  form="wa-checkout-form"
                  disabled={checkoutBusy}
                  className="wa-btn w-full py-3.5 rounded-full text-xs uppercase tracking-[0.16em] font-semibold flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.98] transition-transform"
                >
                  <MessageCircle className="w-4 h-4" />
                  {checkoutBusy ? "Preparing WhatsApp…" : "Order on WhatsApp"}
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Wishlist Drawer */}
      {wishlistOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#141414]/45 backdrop-blur-sm"
            onClick={() => setWishlistOpen(false)}
          />
          <aside className="animate-drawer-right relative bg-[#FAF9F6] w-full max-w-md h-full shadow-2xl flex flex-col">
            <div className="px-6 py-5 border-b border-[#141414]/8 flex items-center justify-between">
              <h3 className="font-serif-luxury text-2xl text-[#141414]">
                Saved Scents ({wishlistProducts.length})
              </h3>
              <button
                type="button"
                onClick={() => setWishlistOpen(false)}
                className="w-9 h-9 rounded-full bg-[#F2EFE9] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {wishlistProducts.length === 0 ? (
                <p className="text-sm text-[#5C5852] text-center py-14">
                  Tap the heart icon on any fragrance to save it here.
                </p>
              ) : (
                wishlistProducts.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 bg-white rounded-2xl p-3 border border-[#141414]/6"
                  >
                    <img
                      src={p.image_url}
                      alt={p.name}
                      className="w-16 h-16 rounded-xl object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-serif-luxury text-lg leading-tight">
                        {p.name}
                      </p>
                      <p className="text-xs text-[#5C5852]">
                        {price(getStartingPrice(p.product_variants))}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setWishlistOpen(false);
                        openProductModal(p);
                      }}
                      className="px-3.5 py-2 rounded-full bg-[#141414] text-[#FAF9F6] text-[10px] uppercase tracking-[0.14em]"
                    >
                      View
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#141414] text-[#FAF9F6] text-xs tracking-[0.08em] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
