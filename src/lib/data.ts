import { createPublicClient } from "@/lib/supabase/public";
import type { Product, StoreSettings, Taxonomy } from "@/lib/types";

export const DEFAULT_SETTINGS: StoreSettings = {
  id: 1,
  brand_name: "KADAR FRAGRANCES",
  brand_tagline: "SCENT · STYLE · YOU",
  currency_symbol: "₹",
  currency_locale: "en-IN",
  whatsapp_number: "919633787764",
  whatsapp_default_greeting:
    "Hello Kadar Fragrances, I would like assistance choosing a perfume.",
  announcement_text:
    "Feel the Essence of Elegance · Long-Lasting 8+ Hour Fragrances · Direct WhatsApp Ordering",
  free_shipping_threshold: 1499,
  flat_shipping_fee: 0,
  hero_eyebrow: "SCENT · STYLE · YOU · 8+ HOUR LONGEVITY",
  hero_headline: "Feel the Essence of Elegance.",
  hero_subheadline:
    "A fragrance that adds confidence to your every moment—blended with premium, skin-friendly aromatic oils for crisp 8+ hour wear.",
  hero_cta_primary: "Explore Collection",
  hero_cta_secondary: "Our Promise",
  hero_image_url: "/assets/images/hero-banner.jpg",
  hero_image_alt: "Kadar Fragrances bottle on travertine stone",
  campaign_video_url: "/assets/video/kadar-campaign.mp4",
  campaign_poster_url: "/assets/video/kadar-campaign-poster.jpg",
  craft_eyebrow: "OUR PROMISE",
  craft_headline: "Crafted With Passion. Blended for Every Moment.",
  craft_lead:
    "Every Kadar Fragrances bottle is formulated with fine fragrance oils, balanced perfume base, and aqua—delivering smooth, skin-friendly performance that lasts 8+ hours.",
  craft_body:
    "From Kolachery, Kambil in Kannur, Kerala to fragrance lovers everywhere, we bring modern luxury scents without the inflated retail markup. Order directly with us on WhatsApp for fast confirmation and dispatch.",
  craft_image_url: "/assets/images/craft-atelier.jpg",
  craft_image_alt: "Artisanal fragrance oils and botanicals",
  craft_pillars: [
    { label: "Longevity", value: "8+ Hours" },
    { label: "Formulation", value: "Skin Friendly" },
    { label: "Quality", value: "Fine Oils" },
  ],
  contact_email: null,
  contact_phone_display: "+91 96337 87764",
  contact_address: "Kolachery, Kambil, Kannur, Kerala",
  contact_hours: "Mon – Sun · 9:30 AM – 9:00 PM IST",
  social_links: [
    {
      label: "Instagram · @kadar.fragrance",
      url: "https://www.instagram.com/kadar.fragrance/?utm_source=qr&r=nametag",
    },
    { label: "WhatsApp Concierge", url: "https://wa.me/919633787764" },
    { label: "Our Promise", url: "#craft" },
  ],
  updated_at: new Date().toISOString(),
};

export async function getStoreData(): Promise<{
  settings: StoreSettings;
  products: Product[];
  categories: string[];
  families: string[];
}> {
  const supabase = createPublicClient();

  const [settingsRes, productsRes, taxRes] = await Promise.all([
    supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
    supabase
      .from("products")
      .select("*, product_variants(*)")
      .eq("is_active", true)
      .order("featured_order", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("taxonomies")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
  ]);

  const settings: StoreSettings = settingsRes.data
    ? { ...DEFAULT_SETTINGS, ...settingsRes.data }
    : DEFAULT_SETTINGS;

  const products: Product[] = ((productsRes.data as Product[]) || []).map((p) => ({
    ...p,
    pyramid: p.pyramid || { top: [], heart: [], base: [] },
    gallery_urls: p.gallery_urls || [],
    product_variants: [...(p.product_variants || [])].sort(
      (a, b) => a.sort_order - b.sort_order || a.price - b.price
    ),
  }));

  const taxonomies = (taxRes.data as Taxonomy[]) || [];
  const categories = [
    "All",
    ...taxonomies.filter((t) => t.type === "category").map((t) => t.name),
  ];
  const families = [
    "All",
    ...taxonomies.filter((t) => t.type === "family").map((t) => t.name),
  ];

  return {
    settings,
    products,
    categories: categories.length > 1 ? categories : ["All", "Men", "Women", "Unisex"],
    families:
      families.length > 1
        ? families
        : ["All", "Woody", "Fresh", "Oriental", "Floral"],
  };
}
