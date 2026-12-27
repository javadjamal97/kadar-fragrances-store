export interface ScentPyramid {
  top: string[];
  heart: string[];
  base: string[];
}

export interface ProductVariant {
  id: string;
  product_id: string;
  size: string;
  price: number;
  compare_at_price: number | null;
  stock_qty: number;
  sku: string | null;
  sort_order: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: string;
  family: string;
  badge: string | null;
  aura_rgb: string;
  short_notes: string;
  description: string;
  image_url: string;
  gallery_urls: string[];
  longevity: string;
  sillage: string;
  pyramid: ScentPyramid;
  in_stock: boolean;
  is_active: boolean;
  featured_order: number;
  created_at: string;
  updated_at: string;
  product_variants: ProductVariant[];
}

export interface CraftPillar {
  label: string;
  value: string;
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface StoreSettings {
  id: number;
  brand_name: string;
  brand_tagline: string;
  currency_symbol: string;
  currency_locale: string;
  whatsapp_number: string;
  whatsapp_default_greeting: string;
  announcement_text: string;
  free_shipping_threshold: number;
  flat_shipping_fee: number;
  hero_eyebrow: string;
  hero_headline: string;
  hero_subheadline: string;
  hero_cta_primary: string;
  hero_cta_secondary: string;
  hero_image_url: string;
  hero_image_alt: string;
  campaign_video_url: string;
  campaign_poster_url: string;
  craft_eyebrow: string;
  craft_headline: string;
  craft_lead: string;
  craft_body: string;
  craft_image_url: string;
  craft_image_alt: string;
  craft_pillars: CraftPillar[];
  contact_email: string | null;
  contact_phone_display: string;
  contact_address: string;
  contact_hours: string;
  social_links: SocialLink[];
  updated_at: string;
}

export interface Taxonomy {
  id: string;
  type: "category" | "family";
  name: string;
  sort_order: number;
  is_active: boolean;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  variant_size: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  image_url: string | null;
}

export interface Order {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string | null;
  customer_city: string | null;
  customer_address: string | null;
  customer_notes: string | null;
  subtotal: number;
  shipping_fee: number;
  total: number;
  status: OrderStatus;
  source: "whatsapp_checkout" | "whatsapp_quick_order" | "manual";
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
}

export interface CartItem {
  productId: string;
  variantId: string;
  name: string;
  size: string;
  price: number;
  imageUrl: string;
  quantity: number;
}
