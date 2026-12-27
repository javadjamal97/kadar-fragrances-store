export function formatPrice(
  amount: number,
  symbol = "₹",
  locale = "en-IN"
): string {
  const num = Number(amount || 0);
  return `${symbol}${num.toLocaleString(locale)}`;
}

export function normalizeWhatsAppNumber(raw: string): string {
  return String(raw || "").replace(/[^0-9]/g, "");
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const num = normalizeWhatsAppNumber(phone);
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function getStartingPrice(variants: { price: number }[] | undefined): number {
  if (!variants || variants.length === 0) return 0;
  return Math.min(...variants.map((v) => v.price));
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; badgeClass: string; waTemplate: (code: string, name: string) => string }
> = {
  pending: {
    label: "Pending",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    waTemplate: (code, name) =>
      `Hello ${name}, thank you for your Kadar Fragrances order (${code})! We received your request and will confirm shortly.`,
  },
  confirmed: {
    label: "Confirmed",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
    waTemplate: (code, name) =>
      `Hello ${name}, your Kadar Fragrances order (${code}) is CONFIRMED! We are preparing your fragrance for dispatch.`,
  },
  packed: {
    label: "Packed",
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    waTemplate: (code, name) =>
      `Hello ${name}, your Kadar Fragrances order (${code}) has been carefully packed and is ready to ship!`,
  },
  shipped: {
    label: "Shipped",
    badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
    waTemplate: (code, name) =>
      `Hello ${name}, great news! Your Kadar Fragrances order (${code}) has been SHIPPED and is on its way to you.`,
  },
  delivered: {
    label: "Delivered",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    waTemplate: (code, name) =>
      `Hello ${name}, thank you for choosing Kadar Fragrances (${code})! We hope you love your scent. Feel free to message us anytime.`,
  },
  cancelled: {
    label: "Cancelled",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    waTemplate: (code, name) =>
      `Hello ${name}, your Kadar Fragrances order (${code}) has been cancelled as requested. Let us know if you need any help.`,
  },
};
