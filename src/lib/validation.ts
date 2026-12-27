import { z } from "zod";

export const orderItemInputSchema = z.object({
  variantId: z.string().uuid(),
  quantity: z.number().int().min(1).max(50),
});

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(1, "Please enter your name").max(120),
  customerPhone: z.string().trim().max(30).optional().default(""),
  customerCity: z.string().trim().max(80).optional().default(""),
  customerAddress: z.string().trim().max(400).optional().default(""),
  customerNotes: z.string().trim().max(500).optional().default(""),
  source: z
    .enum(["whatsapp_checkout", "whatsapp_quick_order"])
    .optional()
    .default("whatsapp_checkout"),
  items: z.array(orderItemInputSchema).min(1).max(30),
});

export const variantInputSchema = z.object({
  id: z.string().uuid().optional(),
  size: z.string().trim().min(1, "Size is required").max(40),
  price: z.coerce.number().int().min(0).max(1000000),
  compare_at_price: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().int().min(0).max(1000000).nullable()
  ),
  stock_qty: z.coerce.number().int().min(0).max(100000).default(25),
  sku: z.string().trim().max(60).optional().nullable(),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const productInputSchema = z.object({
  slug: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1, "Product name is required").max(120),
  subtitle: z.string().trim().max(160).default(""),
  category: z.string().trim().min(1).max(60),
  family: z.string().trim().min(1).max(60),
  badge: z.string().trim().max(40).nullable().optional(),
  aura_rgb: z.string().trim().max(30).default("194, 142, 78"),
  short_notes: z.string().trim().max(240).default(""),
  description: z.string().trim().max(3000).default(""),
  image_url: z.string().trim().min(1, "Product image is required").max(1000),
  gallery_urls: z.array(z.string().trim().max(1000)).optional().default([]),
  longevity: z.string().trim().max(60).default("8+ Hours"),
  sillage: z.string().trim().max(60).default("Moderate to Strong"),
  pyramid: z.object({
    top: z.array(z.string().trim().min(1).max(60)).default([]),
    heart: z.array(z.string().trim().min(1).max(60)).default([]),
    base: z.array(z.string().trim().min(1).max(60)).default([]),
  }),
  in_stock: z.boolean().default(true),
  is_active: z.boolean().default(true),
  featured_order: z.coerce.number().int().min(0).max(9999).default(100),
  variants: z.array(variantInputSchema).min(1, "Add at least one size/price"),
});

export const analyticsEventSchema = z.object({
  event_type: z.enum([
    "product_view",
    "add_to_cart",
    "whatsapp_enquiry",
    "checkout_started",
    "page_view",
  ]),
  product_id: z.string().uuid().nullable().optional(),
  metadata: z.record(z.unknown()).optional().default({}),
});
