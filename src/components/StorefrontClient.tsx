"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  Instagram,
  Menu,
  MessageCircle,
  Minus,
  Pause,
  Play,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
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

interface HeroSlide {
  id: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  image: string;
  imageAlt: string;
  ctaPrimary: string;
  ctaSecondary: string;
  product?: Product;
}

const CART_KEY = "kadar_fragrances_cart_v2";
const WISHLIST_KEY = "kadar_fragrances_wishlist_v2";
const SLIDE_DURATION_MS = 6000;

function trackEvent(
  event_type: "product_view" | "add_to_cart" | "whatsapp_enquiry" | "checkout_started",
  product_id?: string | null,
  metadata?: Record<string, unknown>
) {
  try {
    void fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_type,
        product_id: product_id ?? null,
        metadata,
      }),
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
  const [scrollPct, setScrollPct] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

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
  const [filmPlaying, setFilmPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Story hero carousel state
  const heroSlides = useMemo<HeroSlide[]>(() => {
    const featured = products.slice(0, 4);
    const base: HeroSlide = {
      id: "brand-hero",
      eyebrow: settings.hero_eyebrow,
      headline: settings.hero_headline,
      subheadline: settings.hero_subheadline,
      image: settings.hero_image_url,
      imageAlt: settings.hero_image_alt,
      ctaPrimary: settings.hero_cta_primary || "Explore Collection",
      ctaSecondary: settings.hero_cta_secondary || "Our Promise",
    };

    const productSlides: HeroSlide[] = featured.map((p) => ({
      id: `slide-${p.id}`,
      eyebrow: `${p.category} · ${p.family}${p.badge ? ` · ${p.badge}` : ""}`,
      headline: p.name,
      subheadline:
        p.short_notes || p.description.slice(0, 120) || p.subtitle,
      image: p.image_url,
      imageAlt: p.name,
      ctaPrimary: `View ${p.name}`,
      ctaSecondary: "Explore All",
      product: p,
    }));

    return [base, ...productSlides];
  }, [settings, products]);

  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const nextSlide = useCallback(() => {
    setSlideIdx((i) => (i + 1) % heroSlides.length);
  }, [heroSlides.length]);

  const prevSlide = useCallback(() => {
    setSlideIdx((i) => (i - 1 + heroSlides.length) % heroSlides.length);
  }, [heroSlides.length]);

  useEffect(() => {
    if (paused || heroSlides.length <= 1) return;
    const t = setTimeout(nextSlide, SLIDE_DURATION_MS);
    return () => clearTimeout(t);
  }, [slideIdx, paused, heroSlides.length, nextSlide]);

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
    }, 2400);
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
      // ignore storage errors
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
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      const docH =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(docH > 0 ? Math.min(100, (y / docH) * 100) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (activeCategory !== "All" && p.category !== activeCategory)
        return false;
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

  const activeFilterCount =
    (activeFamily !== "All" ? 1 : 0) + (sortBy !== "featured" ? 1 : 0);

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
        setCheckoutError(
          data.error || "Could not create order. Please try again."
        );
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

  const currentSlide = heroSlides[slideIdx] || heroSlides[0];
  const selectedVariant = activeProduct?.product_variants[activeVariantIdx];
  const searchPlaceholder =
    products.length >= 2
      ? `Search ${products[0].name}, ${products[1].name}…`
      : "Search fragrances, notes…";

  return (
    <div id="top" className="min-h-screen bg-[#FAF9F6] text-[#141414]">
      {/* Champagne Scroll Progress Line */}
      <div
        className="scroll-progress"
        style={{ width: `${scrollPct}%` }}
        aria-hidden="true"
      />

      {/* Top Announcement Bar */}
      <div className="bg-[#141414] text-[#FAF9F6] text-[10px] sm:text-[11px] tracking-[0.14em] sm:tracking-[0.18em] leading-relaxed uppercase text-center py-2.5 px-4">
        <p>{settings.announcement_text}</p>
      </div>

      {/* Floating Glassmorphic Pill Header */}
      <div className="sticky top-2.5 z-40 px-3 sm:px-6 lg:px-10">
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
            <span className="font-serif-luxury text-[14px] sm:text-xl lg:text-2xl tracking-[0.14em] sm:tracking-[0.2em] text-[#141414] whitespace-nowrap leading-none">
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

      {/* Full-Bleed Editorial Story Carousel Hero (Matches Reference + Upgraded) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-10 pt-3 sm:pt-5 pb-8 sm:pb-12">
        <div
          className="relative rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden min-h-[540px] sm:min-h-[600px] lg:min-h-[640px] bg-[#E8E2D8] shadow-[0_24px_60px_-24px_rgba(20,20,20,0.22)] flex flex-col justify-between"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* Full-bleed background image with smooth Ken Burns zoom */}
          <img
            key={currentSlide.id}
            src={currentSlide.image}
            alt={currentSlide.imageAlt}
            className="animate-ken-burns absolute inset-0 w-full h-full object-cover object-center"
          />

          {/* Soft Luxury Readability Veil */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#FAF9F6]/92 via-[#FAF9F6]/72 to-[#FAF9F6]/15 sm:to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#FAF9F6]/65 via-transparent to-[#FAF9F6]/25 sm:hidden" />

          {/* Top Story Progress Bars */}
          <div className="relative z-10 px-4 sm:px-8 pt-4 sm:pt-6 flex items-center gap-2">
            {heroSlides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlideIdx(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className="flex-1 h-[3px] rounded-full bg-[#141414]/15 overflow-hidden cursor-pointer"
              >
                <div
                  key={`${s.id}-${slideIdx}-${paused}`}
                  className={`h-full bg-[#141414] rounded-full ${
                    idx < slideIdx
                      ? "w-full"
                      : idx === slideIdx
                      ? paused
                        ? "w-1/2"
                        : "w-full animate-story-fill"
                      : "w-0"
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Center-Left Editorial Content */}
          <div className="relative z-10 px-5 sm:px-10 lg:px-14 pb-20 sm:pb-16 pt-10 max-w-xl space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-surface text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#9A7F58] font-medium max-w-full">
              <Sparkles className="w-3 h-3 shrink-0" />
              <span className="leading-snug">{currentSlide.eyebrow}</span>
            </div>

            <h1 className="font-serif-luxury text-[42px] sm:text-6xl lg:text-[70px] leading-[1.02] tracking-tight text-[#141414]">
              {currentSlide.headline}
            </h1>

            <p className="text-[#3C3833] text-sm sm:text-base leading-relaxed max-w-md">
              {currentSlide.subheadline}
            </p>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 pt-2">
              {currentSlide.product ? (
                <button
                  type="button"
                  onClick={() => openProductModal(currentSlide.product!)}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#141414] text-[#FAF9F6] text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-[#B89B72] transition-colors shadow-lg"
                >
                  <span>{currentSlide.ctaPrimary}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <a
                  href="#collection"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#141414] text-[#FAF9F6] text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-[#B89B72] transition-colors shadow-lg"
                >
                  <span>{currentSlide.ctaPrimary}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              )}

              <a
                href={currentSlide.product ? "#collection" : "#craft"}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full glass-surface text-[#141414] text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-white transition-colors"
              >
                {currentSlide.ctaSecondary}
              </a>
            </div>
          </div>

          {/* Bottom-Right Floating Carousel Controls Pill */}
          <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 z-20 flex items-center gap-1.5 glass-surface rounded-full p-1.5 shadow-md">
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous slide"
              className="w-9 h-9 rounded-full bg-[#141414] text-[#FAF9F6] flex items-center justify-center hover:bg-[#B89B72] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Play slideshow" : "Pause slideshow"}
              className="w-9 h-9 rounded-full text-[#141414] flex items-center justify-center hover:bg-white transition-colors"
            >
              {paused ? (
                <Play className="w-3.5 h-3.5" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next slide"
              className="w-9 h-9 rounded-full bg-[#141414] text-[#FAF9F6] flex items-center justify-center hover:bg-[#B89B72] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Luxury Scrolling Marquee Strip */}
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-10 pb-6 sm:pb-8">
        <div className="rounded-full bg-[#F2EFE9]/85 border border-[#141414]/6 py-3 overflow-hidden">
          <div className="animate-marquee text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#5C5852] whitespace-nowrap">
            {[0, 1].map((loop) => (
              <div key={loop} className="flex items-center gap-6 sm:gap-8 pr-6 sm:pr-8">
                <span className="inline-flex items-center gap-6 sm:gap-8">
                  <span>8+ Hour Longevity</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#B89B72]" />
                </span>
                <span className="inline-flex items-center gap-6 sm:gap-8">
                  <span>Saffron &amp; Magnolia</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#B89B72]" />
                </span>
                <span className="inline-flex items-center gap-6 sm:gap-8">
                  <span>Skin-Friendly Fine Oils</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#B89B72]" />
                </span>
                <span className="inline-flex items-center gap-6 sm:gap-8">
                  <span>Direct WhatsApp Ordering</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#B89B72]" />
                </span>
                <span className="inline-flex items-center gap-6 sm:gap-8">
                  <span>{settings.brand_tagline}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#B89B72]" />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Official Campaign Film Card (ABOVE Product List — matches photo-1.png) */}
      {settings.campaign_video_url && (
        <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-10 pb-10 sm:pb-14">
          <div className="bg-[#141414] rounded-[2rem] sm:rounded-[2.5rem] p-5 sm:p-8 lg:p-10 text-[#FAF9F6] shadow-[0_24px_60px_-24px_rgba(20,20,20,0.45)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/10 text-[10px] uppercase tracking-[0.18em] text-[#E6D7C1] font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#B89B72]" />
                  Official Campaign Film
                </span>
                <h2 className="font-serif-luxury text-3xl sm:text-4xl lg:text-5xl text-[#FAF9F6] leading-tight">
                  Introducing Kadar Fragrances
                </h2>
              </div>

              <a
                href="#collection"
                className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 border border-white/12 text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#FAF9F6] hover:bg-[#B89B72] hover:text-[#141414] transition-colors whitespace-nowrap"
              >
                <span>Shop the Film</span>
                <ArrowDownRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="relative rounded-[1.5rem] sm:rounded-[1.75rem] overflow-hidden bg-black aspect-video max-h-[520px] w-full">
              <video
                ref={videoRef}
                controls={filmPlaying}
                playsInline
                preload="metadata"
                poster={settings.campaign_poster_url || undefined}
                onPlay={() => setFilmPlaying(true)}
                onPause={() => setFilmPlaying(false)}
                onEnded={() => setFilmPlaying(false)}
                className="w-full h-full object-cover"
              >
                <source src={settings.campaign_video_url} type="video/mp4" />
              </video>

              {!filmPlaying && (
                <button
                  type="button"
                  onClick={() => {
                    setFilmPlaying(true);
                    void videoRef.current?.play();
                  }}
                  aria-label="Play campaign film"
                  className="absolute inset-0 bg-black/20 flex flex-col items-center justify-center gap-4 group cursor-pointer"
                >
                  <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#FAF9F6] text-[#141414] flex items-center justify-center shadow-2xl group-hover:scale-105 transition-transform">
                    <Play className="w-6 h-6 sm:w-7 sm:h-7 ml-1 fill-[#141414]" />
                  </span>
                  <span className="px-5 py-2 rounded-full bg-[#141414]/80 backdrop-blur-md border border-white/15 text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#FAF9F6] font-medium">
                    Watch Campaign Film
                  </span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Collection Section — 2-Column Frameless Editorial Grid on Mobile */}
      <section
        id="collection"
        className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-10 py-4 sm:py-10 scroll-mt-24"
      >
        <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#9A7F58] mb-4">
          The Collection
        </p>
        {/* Clean Search + Filter Row (Matches Reference Screenshot) */}
        <div className="flex items-center gap-2.5 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#5C5852] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full pl-11 pr-4 py-3 rounded-full bg-white border border-[#141414]/10 text-sm placeholder:text-[#8B857C] focus:outline-none focus:border-[#B89B72] shadow-[0_6px_18px_-12px_rgba(20,20,20,0.12)]"
            />
          </div>

          <button
            type="button"
            onClick={() => setFilterSheetOpen(true)}
            className="shrink-0 inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-white border border-[#141414]/12 text-[11px] uppercase tracking-[0.15em] font-medium text-[#141414] hover:border-[#141414] transition-colors shadow-[0_6px_18px_-12px_rgba(20,20,20,0.12)]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#B89B72] text-white text-[9px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Category Pills Rail */}
        <div className="flex items-center justify-between gap-4 mb-6 sm:mb-8">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`pill-btn shrink-0 px-4 py-2 rounded-full text-[11px] uppercase tracking-[0.14em] font-medium ${
                  activeCategory === cat ? "active" : ""
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Desktop Family Quick Filter */}
          <div className="hidden lg:flex items-center gap-1.5 bg-[#F2EFE9]/80 p-1 rounded-full shrink-0">
            {families.map((fam) => (
              <button
                key={fam}
                type="button"
                onClick={() => setActiveFamily(fam)}
                className={`px-3.5 py-1.5 rounded-full text-[10px] uppercase tracking-[0.14em] font-medium transition-all ${
                  activeFamily === fam
                    ? "bg-[#B89B72] text-white shadow-sm"
                    : "text-[#5C5852] hover:text-[#141414]"
                }`}
              >
                {fam === "All" ? "All Notes" : fam}
              </button>
            ))}
          </div>
        </div>

        {/* Products Grid: 2 Columns on Mobile, 3 on Tablet, 4 on Wide Desktop */}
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
                setSortBy("featured");
              }}
              className="mt-2 px-5 py-2.5 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.15em]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3.5 gap-y-7 sm:gap-x-6 sm:gap-y-10">
            {filteredProducts.map((product) => {
              const firstVariant = product.product_variants[0];
              const isWished = wishlist.includes(product.id);
              const startingPrice = getStartingPrice(product.product_variants);
              const comparePrice = firstVariant?.compare_at_price;

              return (
                <article
                  key={product.id}
                  className="editorial-card group flex flex-col min-w-0"
                >
                  {/* Frameless Rounded Image */}
                  <div
                    className="editorial-frame relative rounded-[1.5rem] sm:rounded-[1.85rem] overflow-hidden bg-[#ECE6DC] aspect-[4/5] cursor-pointer"
                    onClick={() => openProductModal(product)}
                    style={{
                      boxShadow: `0 18px 36px -22px rgba(${product.aura_rgb}, 0.5)`,
                    }}
                  >
                    <img
                      src={product.image_url}
                      alt={product.name}
                      loading="lazy"
                      className="editorial-img w-full h-full object-cover"
                    />

                    {/* Top Row: Badge + Heart */}
                    <div className="absolute top-2.5 left-2.5 right-2.5 sm:top-3.5 sm:left-3.5 sm:right-3.5 flex items-center justify-between gap-1.5">
                      {!product.in_stock ? (
                        <span className="px-2.5 py-1 rounded-full bg-[#141414]/85 text-[#FAF9F6] text-[9px] uppercase tracking-[0.12em] font-medium whitespace-nowrap">
                          Sold Out
                        </span>
                      ) : product.badge ? (
                        <span className="px-2.5 sm:px-3 py-1 rounded-full glass-pill text-[#141414] text-[9px] sm:text-[10px] uppercase tracking-[0.12em] font-medium whitespace-nowrap">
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
                        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full glass-pill flex items-center justify-center text-[#141414] hover:scale-105 active:scale-95 transition-transform shrink-0"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                            isWished ? "fill-[#B89B72] text-[#B89B72]" : ""
                          }`}
                        />
                      </button>
                    </div>

                    {/* Subtle Quick-Add '+' Button */}
                    {product.in_stock && firstVariant && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(product, 0, 1);
                        }}
                        aria-label={`Add ${product.name} to bag`}
                        className="absolute bottom-2.5 right-2.5 sm:bottom-3.5 sm:right-3.5 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#141414]/88 text-[#FAF9F6] flex items-center justify-center hover:bg-[#B89B72] active:scale-90 transition-all shadow-md"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Clean Airy Editorial Metadata */}
                  <div
                    className="pt-3 px-0.5 flex flex-col gap-1 cursor-pointer min-w-0"
                    onClick={() => openProductModal(product)}
                  >
                    <div className="flex items-center justify-between gap-1.5 min-w-0">
                      <span className="text-[9px] sm:text-[10px] uppercase tracking-[0.14em] text-[#9A7F58] font-medium truncate">
                        {product.category}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F2EFE9] text-[#5C5852] text-[8.5px] sm:text-[9.5px] uppercase tracking-[0.11em] font-medium whitespace-nowrap shrink-0">
                        {product.family}
                      </span>
                    </div>

                    <h3 className="font-serif-luxury text-[21px] sm:text-2xl text-[#141414] leading-tight truncate">
                      {product.name}
                    </h3>

                    <p className="text-[11px] sm:text-xs text-[#5C5852] truncate">
                      {product.short_notes || product.subtitle}
                    </p>

                    <div className="pt-1 flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-1.5 min-w-0">
                        <span className="text-[14px] sm:text-[15px] font-semibold text-[#141414] tabular-nums">
                          {price(startingPrice)}
                        </span>
                        {comparePrice && comparePrice > startingPrice && (
                          <span className="text-[11px] text-[#8B857C] line-through tabular-nums">
                            {price(comparePrice)}
                          </span>
                        )}
                      </div>
                      {firstVariant && (
                        <span className="text-[9.5px] sm:text-[10px] uppercase tracking-[0.14em] text-[#8B857C] font-medium whitespace-nowrap shrink-0">
                          {firstVariant.size}
                        </span>
                      )}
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
        className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-10 py-8 sm:py-16 scroll-mt-24"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-center bg-[#F2EFE9]/75 rounded-[2rem] sm:rounded-[2.5rem] p-5 sm:p-10 lg:p-12 border border-[#141414]/5">
          <div className="lg:col-span-5">
            <div className="rounded-[1.75rem] overflow-hidden aspect-[4/5] bg-white shadow-sm">
              <img
                src={settings.craft_image_url}
                alt={settings.craft_image_alt}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#9A7F58]">
              {settings.craft_eyebrow}
            </p>
            <h2 className="font-serif-luxury text-3xl sm:text-5xl text-[#141414] leading-[1.06]">
              {settings.craft_headline}
            </h2>
            <p className="text-[#141414]/85 text-sm sm:text-base leading-relaxed">
              {settings.craft_lead}
            </p>
            <p className="text-[#5C5852] text-sm leading-relaxed">
              {settings.craft_body}
            </p>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-2">
              {settings.craft_pillars.map((pillar, idx) => (
                <div
                  key={idx}
                  className="pillar-card p-3 sm:p-5 rounded-[1.25rem] sm:rounded-[1.5rem] text-center sm:text-left"
                >
                  <p className="text-[8.5px] sm:text-[10px] uppercase tracking-[0.12em] text-[#9A7F58]">
                    {pillar.label}
                  </p>
                  <p className="font-serif-luxury text-base sm:text-2xl text-[#141414] mt-1 leading-tight">
                    {pillar.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer / Concierge — Soft Sand Rounded Card (matches photo-2.png) */}
      <footer
        id="concierge"
        className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-10 pt-6 pb-10 sm:pb-14 scroll-mt-24"
      >
        <div className="bg-[#F2EFE9]/85 rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-10 lg:p-12 border border-[#141414]/5 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
            {/* Brand column */}
            <div className="md:col-span-5 space-y-4">
              <div className="flex items-center gap-3.5">
                <img
                  src="/assets/images/kadar-logo.png"
                  alt="Kadar Fragrances Crest"
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover shadow-sm shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-serif-luxury text-2xl sm:text-[26px] tracking-[0.14em] text-[#141414] leading-tight">
                    {settings.brand_name}
                  </p>
                  <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#9A7F58] mt-1">
                    {settings.brand_tagline}
                  </p>
                </div>
              </div>
              <p className="text-sm text-[#5C5852] leading-relaxed max-w-sm">
                Feel the Essence of Elegance. Premium long-lasting 8+ hour
                fragrances crafted with fine oils — order directly via WhatsApp.
              </p>
            </div>

            {/* Contact & Location column */}
            <div className="md:col-span-4 space-y-3">
              <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#141414] font-semibold">
                Contact &amp; Location
              </p>
              <div className="space-y-1 text-sm text-[#5C5852]">
                <p>{settings.contact_address}</p>
                <p>{settings.contact_hours}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <a
                  href={defaultWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("whatsapp_enquiry")}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#141414]/8 text-xs font-medium text-[#141414] shadow-sm hover:border-[#B89B72] transition-colors"
                >
                  {settings.contact_phone_display}
                </a>
                <a
                  href={
                    settings.social_links.find((s) =>
                      s.url.toLowerCase().includes("instagram")
                    )?.url || "https://www.instagram.com/kadar.fragrance/"
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#141414]/8 text-xs font-medium text-[#141414] shadow-sm hover:border-[#B89B72] transition-colors"
                >
                  <Instagram className="w-3.5 h-3.5 text-[#9A7F58]" />
                  <span>@kadar.fragrance</span>
                </a>
              </div>
            </div>

            {/* Follow & Explore column */}
            <div className="md:col-span-3 space-y-3">
              <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#141414] font-semibold">
                Follow &amp; Explore
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-2.5">
                {settings.social_links.map((s, idx) => (
                  <a
                    key={idx}
                    href={s.url}
                    target={s.url.startsWith("http") ? "_blank" : undefined}
                    rel={
                      s.url.startsWith("http")
                        ? "noopener noreferrer"
                        : undefined
                    }
                    className="text-[11px] uppercase tracking-[0.16em] text-[#5C5852] hover:text-[#141414] transition-colors"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-[#141414]/10 pt-7 text-center space-y-2.5">
            <p className="text-xs text-[#5C5852]">
              © {new Date().getFullYear()} {settings.brand_name}. All rights
              reserved.
            </p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#8B857C]">
              {settings.contact_address}
            </p>
            <p className="text-xs text-[#5C5852] pt-0.5">
              Made by{" "}
              <a
                href="https://optistackai.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#141414] underline underline-offset-4 hover:text-[#9A7F58] transition-colors"
              >
                OptiStack AI
              </a>
            </p>
            <div className="pt-3">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/85 border border-[#141414]/10 text-[10px] uppercase tracking-[0.16em] text-[#5C5852] hover:text-[#141414] hover:border-[#141414]/30 transition-colors"
              >
                Admin Panel
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Circular WhatsApp Concierge Button (Matches Reference) */}
      <a
        href={defaultWaUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent("whatsapp_enquiry")}
        aria-label="Chat on WhatsApp"
        className="floating-wa fixed bottom-5 right-4 sm:right-6 z-30 w-12 h-12 sm:w-auto sm:h-12 sm:px-5 rounded-full bg-[#141414] text-[#FAF9F6] flex items-center justify-center gap-2 text-xs uppercase tracking-[0.14em] font-medium"
      >
        <MessageCircle className="w-5 h-5 sm:w-4 sm:h-4" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>

      {/* Filter & Sort Bottom Sheet (Mobile-first) */}
      {filterSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="fixed inset-0 bg-[#141414]/45 backdrop-blur-sm"
            onClick={() => setFilterSheetOpen(false)}
          />
          <div className="animate-sheet-up relative bg-[#FAF9F6] w-full sm:max-w-md rounded-t-[2rem] sm:rounded-[2rem] p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-luxury text-2xl text-[#141414]">
                Filter & Sort
              </h3>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="w-9 h-9 rounded-full bg-[#F2EFE9] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7F58]">
                Fragrance Family
              </p>
              <div className="flex flex-wrap gap-2">
                {families.map((fam) => (
                  <button
                    key={fam}
                    type="button"
                    onClick={() => setActiveFamily(fam)}
                    className={`family-pill px-4 py-2 rounded-full text-xs uppercase tracking-[0.14em] font-medium ${
                      activeFamily === fam ? "active" : ""
                    }`}
                  >
                    {fam === "All" ? "All Families" : fam}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7F58]">
                Sort By
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "featured", label: "Featured" },
                  { id: "price-asc", label: "Price: Low → High" },
                  { id: "price-desc", label: "Price: High → Low" },
                  { id: "name", label: "Name: A → Z" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSortBy(opt.id)}
                    className={`px-3.5 py-2.5 rounded-full text-[11px] font-medium border transition-colors ${
                      sortBy === opt.id
                        ? "bg-[#141414] text-white border-[#141414]"
                        : "bg-white text-[#5C5852] border-[#141414]/12"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setActiveFamily("All");
                  setSortBy("featured");
                }}
                className="flex-1 py-3 rounded-full border border-[#141414]/15 text-xs uppercase tracking-[0.14em]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="flex-1 py-3 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.14em] font-medium"
              >
                Show {filteredProducts.length} Scents
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Menu Drawer (matches photo-3.png — NO Admin Panel button) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#141414]/45 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative bg-[#FAF9F6] w-[82vw] max-w-xs h-full rounded-r-[2rem] p-6 flex flex-col justify-between shadow-2xl">
            <div className="space-y-8">
              <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#141414]/8">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="/assets/images/kadar-logo.png"
                    alt="Kadar Crest"
                    className="w-8 h-8 rounded-full object-cover shrink-0"
                  />
                  <span className="font-serif-luxury text-[15px] tracking-[0.12em] text-[#141414] truncate">
                    {settings.brand_name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded-full bg-[#F2EFE9] text-[#141414] flex items-center justify-center shrink-0 hover:bg-[#E8E2D8] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="flex flex-col gap-6 px-1">
                <a
                  href="#collection"
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-serif-luxury text-3xl text-[#141414] hover:text-[#9A7F58] transition-colors"
                >
                  The Collection
                </a>
                <a
                  href="#craft"
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-serif-luxury text-3xl text-[#141414] hover:text-[#9A7F58] transition-colors"
                >
                  Our Promise
                </a>
                <a
                  href="#concierge"
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-serif-luxury text-3xl text-[#141414] hover:text-[#9A7F58] transition-colors"
                >
                  Contact &amp; Location
                </a>
              </nav>
            </div>

            <div className="bg-[#F2EFE9] rounded-[1.5rem] p-5 space-y-3">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#9A7F58] font-medium">
                Direct Ordering
              </p>
              <p className="text-xs text-[#5C5852] leading-relaxed">
                Select your fragrances and complete your order directly with our
                concierge on WhatsApp.
              </p>
              <a
                href={
                  settings.social_links.find((s) =>
                    s.url.toLowerCase().includes("instagram")
                  )?.url || "https://www.instagram.com/kadar.fragrance/"
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#141414]/8 text-xs font-medium text-[#141414] shadow-sm hover:border-[#B89B72] transition-colors"
              >
                <Instagram className="w-3.5 h-3.5 text-[#9A7F58]" />
                <span>@kadar.fragrance</span>
              </a>
            </div>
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
                <div className="space-y-2.5 bg-[#F2EFE9]/75 rounded-2xl p-4">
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
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#141414] text-[#FAF9F6] text-xs tracking-[0.06em] shadow-xl whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}
