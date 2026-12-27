/**
 * ============================================================================
 * KADAR FRAGRANCES — CENTRALIZED STORE CONFIGURATION & PRODUCT CATALOG
 * ============================================================================
 * Edit this single file to update brand settings, WhatsApp number, prices,
 * stock status, or add new fragrances. No other files need to be touched.
 */

window.STORE_CONFIG = {
  // Brand Identity
  brandName: "KADAR FRAGRANCES",
  brandTagline: "SCENT · STYLE · YOU",
  currencySymbol: "₹",
  currencyLocale: "en-IN",

  // WhatsApp Number (international format WITHOUT '+' or spaces)
  whatsappNumber: "919633787764",
  whatsappDefaultGreeting: "Hello Kadar Fragrances, I would like assistance choosing a perfume.",

  // Top Announcement Bar
  announcementText: "Feel the Essence of Elegance · Long-Lasting 8+ Hour Fragrances · Direct WhatsApp Ordering",
  freeShippingThreshold: 1499,

  // Hero Section Copy & Visual
  hero: {
    eyebrow: "SCENT · STYLE · YOU · 8+ HOUR LONGEVITY",
    headline: "Feel the Essence of Elegance.",
    subheadline: "A fragrance that adds confidence to your every moment—blended with premium, skin-friendly aromatic oils for crisp 8+ hour wear.",
    ctaPrimary: "Explore Collection",
    ctaSecondary: "Our Promise",
    image: "assets/images/hero-banner.jpg",
    imageAlt: "Kadar Fragrances frosted glass perfume bottle with gold UV emblem resting on travertine stone"
  },

  // Brand Story ("Our Promise") Section
  craft: {
    eyebrow: "OUR PROMISE",
    headline: "Crafted With Passion. Blended for Every Moment.",
    lead: "Every Kadar Fragrances bottle is formulated with fine fragrance oils, balanced perfume base, and aqua—delivering smooth, skin-friendly performance that lasts 8+ hours.",
    body: "From Kolachery, Kambil in Kannur, Kerala to fragrance lovers everywhere, we bring modern luxury scents without the inflated retail markup. Order directly with us on WhatsApp for fast confirmation and dispatch.",
    image: "assets/images/craft-atelier.jpg",
    imageAlt: "Artisanal fragrance oils, resins, and botanical ingredients arranged on travertine stone",
    pillars: [
      { label: "Longevity", value: "8+ Hours" },
      { label: "Formulation", value: "Skin Friendly" },
      { label: "Quality", value: "Fine Oils" }
    ]
  },

  // Filter Taxonomy
  categories: ["All", "Men", "Women", "Unisex"],
  fragranceFamilies: ["All", "Woody", "Fresh", "Oriental", "Floral"],

  // Footer & Contact Details
  contact: {
    email: null,
    phoneDisplay: "+91 96337 87764",
    address: "Kolachery, Kambil, Kannur, Kerala",
    hours: "Mon – Sun · 9:30 AM – 9:00 PM IST"
  },
  socialLinks: [
    { label: "Instagram · @kadar.fragrance", url: "https://www.instagram.com/kadar.fragrance/?utm_source=qr&r=nametag" },
    { label: "WhatsApp Concierge", url: "https://wa.me/919633787764" },
    { label: "Our Promise", url: "#craft" }
  ]
};

/**
 * ============================================================================
 * PRODUCT CATALOG (5 SIGNATURE KADAR FRAGRANCES)
 * ============================================================================
 */
window.PRODUCTS = [
  {
    id: "burberry",
    auraRgb: "194, 142, 78",
    name: "Burberry",
    subtitle: "Eau de Parfum · 100ml",
    category: "Men",
    family: "Woody",
    featuredOrder: 1,
    inStock: true,
    badge: "Signature",
    shortNotes: "Pine Needle · Benzoin · Triple Cedarwood",
    description: "Bold, warm, and deeply woody. Crisp green pine needle and resinous olibanum open into a rich smoky heart of sweet benzoin and incense, grounded by a powerful trio of Atlas, Himalayan, and Virginia cedarwoods. Formulated for 8+ hours of confident wear.",
    image: "assets/images/burberry.jpg",
    longevity: "8+ Hours",
    sillage: "Strong",
    pyramid: {
      top: ["Pine Needle", "Olibanum (Frankincense)"],
      heart: ["Benzoin", "Incense"],
      base: ["Atlas Cedarwood", "Himalayan Cedarwood", "Virginia Cedarwood"]
    },
    variants: [
      { size: "100ml", price: 999, compareAtPrice: null }
    ]
  },
  {
    id: "chelsea",
    auraRgb: "184, 165, 118",
    name: "Chelsea",
    subtitle: "Eau de Parfum · 50ml",
    category: "Men",
    family: "Fresh",
    featuredOrder: 2,
    inStock: true,
    badge: "Bestseller",
    shortNotes: "Bergamot · Sea Notes · Amber & Cedar",
    description: "Clean, magnetic, and effortlessly versatile. Zesty bergamot, green cardamom, and breezy sea notes transition into an aromatic spiced heart of violet, rosemary, and nutmeg before settling onto warm amber, cedar, and white musk for 8+ hours.",
    image: "assets/images/chelsea.jpg",
    longevity: "8+ Hours",
    sillage: "Moderate to Strong",
    pyramid: {
      top: ["Bergamot", "Cardamom", "Sea Notes"],
      heart: ["Peach", "Violet", "Coriander", "Nutmeg", "Rosemary"],
      base: ["Amber", "Cedar", "White Musk", "Oakmoss", "Patchouli"]
    },
    variants: [
      { size: "50ml", price: 777, compareAtPrice: null }
    ]
  },
  {
    id: "jaguar-blue",
    auraRgb: "120, 168, 198",
    name: "Jaguar Blue",
    subtitle: "Eau de Parfum · 50ml",
    category: "Men",
    family: "Fresh",
    featuredOrder: 3,
    inStock: true,
    badge: "Classic",
    shortNotes: "Bergamot · Juniper Berries · Sandalwood & Musk",
    description: "Crisp, energizing, and refined for everyday confidence. Sparkling citrus notes of bergamot and mandarin blend with juniper berries, lavender, and star anise, warmed by ginger, lotus flower, sandalwood, and smooth white musk lasting 8+ hours.",
    image: "assets/images/jaguar-blue.jpg",
    longevity: "8+ Hours",
    sillage: "Moderate",
    pyramid: {
      top: ["Bergamot", "Mandarin Orange", "Orange", "Juniper Berries", "Lavender", "Basil", "Star Anise"],
      heart: ["Ginger", "Orange Blossom", "Lotus Flower"],
      base: ["Sandalwood", "White Musk", "Benzoin"]
    },
    variants: [
      { size: "50ml", price: 666, compareAtPrice: null }
    ]
  },
  {
    id: "choco-musk",
    auraRgb: "196, 134, 72",
    name: "Choco Musk",
    subtitle: "Eau de Parfum · 50ml",
    category: "Unisex",
    family: "Oriental",
    featuredOrder: 4,
    inStock: true,
    badge: "Gourmand",
    shortNotes: "Warm Vanilla · Rich Chocolate · Cinnamon & Musk",
    description: "Irresistibly cozy and indulgent. Creamy vanilla and rich milk chocolate open into a softly spiced cinnamon heart, melting into a smooth, skin-hugging base of sandalwood, myrrh, delicate rose, and warm musk that lingers for 8+ hours.",
    image: "assets/images/choco-musk.jpg",
    longevity: "8+ Hours",
    sillage: "Moderate to Strong",
    pyramid: {
      top: ["Vanilla", "Chocolate"],
      heart: ["Cinnamon", "Spicy Notes"],
      base: ["Sandalwood", "Myrrh", "Musk", "Rose"]
    },
    variants: [
      { size: "50ml", price: 666, compareAtPrice: null }
    ]
  },
  {
    id: "mariyam",
    auraRgb: "204, 148, 136",
    name: "Mariyam",
    subtitle: "Eau de Parfum · 50ml",
    category: "Women",
    family: "Floral",
    featuredOrder: 5,
    inStock: true,
    badge: "Signature",
    shortNotes: "Saffron · Magnolia · Sandalwood & Amber",
    description: "Graceful, luminous, and softly spiced. Precious saffron, cardamom, and a touch of black pepper illuminate a velvety floral-woody heart of magnolia, driftwood, and creamy sandalwood, resting on a radiant amber trail for 8+ hours.",
    image: "assets/images/mariyam.jpg",
    longevity: "8+ Hours",
    sillage: "Moderate to Strong",
    pyramid: {
      top: ["Black Pepper", "Cardamom", "Saffron"],
      heart: ["Driftwood", "Magnolia", "Sandalwood"],
      base: ["Amber"]
    },
    variants: [
      { size: "50ml", price: 666, compareAtPrice: null }
    ]
  }
];
