import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  Film,
  Package,
  Plus,
  Settings,
  Sparkles,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { formatPrice, getStartingPrice } from "@/lib/format";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const { supabase } = await requireAdmin();

  const { data } = await supabase
    .from("products")
    .select("id, name, category, family, image_url, in_stock, is_active, featured_order, product_variants(price, size)")
    .order("featured_order", { ascending: true })
    .order("created_at", { ascending: false });

  const products = (data as unknown as Pick<
    Product,
    | "id"
    | "name"
    | "category"
    | "family"
    | "image_url"
    | "in_stock"
    | "is_active"
    | "featured_order"
    | "product_variants"
  >[]) || [];

  const visibleCount = products.filter((p) => p.is_active).length;

  const actions = [
    {
      href: "/admin/products?new=1",
      title: "Add New Perfume",
      desc: "Upload a photo, set name, size & price",
      icon: Plus,
      dark: true,
    },
    {
      href: "/admin/products",
      title: "Edit / Delete Perfumes",
      desc: `Change prices, stock, photos (${products.length} total)`,
      icon: Package,
      dark: false,
    },
    {
      href: "/admin/settings#media",
      title: "Change Video & Banner",
      desc: "Upload campaign video or hero photo",
      icon: Film,
      dark: false,
    },
    {
      href: "/admin/settings",
      title: "Edit Website Text",
      desc: "WhatsApp number, address, categories",
      icon: Settings,
      dark: false,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Friendly Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#9A7F58]">
            <Sparkles className="w-3.5 h-3.5" />
            Easy Store Manager
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-5xl text-[#141414]">
            What do you want to update?
          </h1>
          <p className="text-sm text-[#5C5852]">
            {visibleCount} perfume{visibleCount === 1 ? "" : "s"} currently live
            on your website. Tap any card below.
          </p>
        </div>

        <Link
          href="/"
          target="_blank"
          className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-[#141414]/12 text-xs uppercase tracking-[0.14em] font-medium text-[#141414] hover:border-[#141414] transition-colors"
        >
          <span>View Website</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 4 Big Simple Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {actions.map(({ href, title, desc, icon: Icon, dark }) => (
          <Link
            key={href}
            href={href}
            className={`group rounded-[1.75rem] p-6 border transition-all active:scale-[0.98] flex items-center gap-4 ${
              dark
                ? "bg-[#141414] text-[#FAF9F6] border-[#141414] shadow-[0_18px_40px_-20px_rgba(20,20,20,0.45)] hover:bg-[#242424]"
                : "bg-white text-[#141414] border-[#141414]/8 shadow-[0_12px_32px_-20px_rgba(20,20,20,0.14)] hover:border-[#B89B72]"
            }`}
          >
            <span
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                dark
                  ? "bg-[#B89B72] text-[#141414]"
                  : "bg-[#F2EFE9] text-[#9A7F58] group-hover:bg-[#141414] group-hover:text-[#FAF9F6] transition-colors"
              }`}
            >
              <Icon className="w-6 h-6" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-serif-luxury text-2xl leading-tight">
                {title}
              </p>
              <p
                className={`text-xs mt-1 ${
                  dark ? "text-white/75" : "text-[#5C5852]"
                }`}
              >
                {desc}
              </p>
            </div>
            <ArrowRight
              className={`w-5 h-5 shrink-0 transition-transform group-hover:translate-x-1 ${
                dark ? "text-[#B89B72]" : "text-[#9A7F58]"
              }`}
            />
          </Link>
        ))}
      </div>

      {/* Quick List of Current Perfumes */}
      <div className="bg-white rounded-[2rem] p-5 sm:p-6 border border-[#141414]/6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif-luxury text-2xl text-[#141414]">
              Your Perfumes ({products.length})
            </h2>
            <p className="text-xs text-[#5C5852]">
              Tap any perfume to edit its photo, price, or delete it.
            </p>
          </div>
          <Link
            href="/admin/products"
            className="text-xs uppercase tracking-[0.14em] text-[#9A7F58] hover:text-[#141414] font-medium whitespace-nowrap"
          >
            Manage All →
          </Link>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-10 space-y-3">
            <p className="text-sm text-[#5C5852]">
              You don&apos;t have any perfumes yet.
            </p>
            <Link
              href="/admin/products?new=1"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.14em]"
            >
              <Plus className="w-4 h-4" />
              Add Your First Perfume
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {products.map((p) => (
              <Link
                key={p.id}
                href={`/admin/products?edit=${p.id}`}
                className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF9F6] border border-[#141414]/6 hover:border-[#B89B72] transition-colors"
              >
                <img
                  src={p.image_url}
                  alt={p.name}
                  className="w-14 h-14 rounded-xl object-cover bg-[#F2EFE9] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-serif-luxury text-xl leading-tight truncate text-[#141414]">
                    {p.name}
                  </p>
                  <p className="text-xs text-[#5C5852] tabular-nums">
                    {formatPrice(getStartingPrice(p.product_variants))} ·{" "}
                    {p.in_stock ? (
                      <span className="text-emerald-700">In Stock</span>
                    ) : (
                      <span className="text-rose-600">Out of Stock</span>
                    )}
                  </p>
                </div>
                <span className="px-3 py-1.5 rounded-full bg-white border border-[#141414]/10 text-[10px] uppercase tracking-[0.12em] font-medium text-[#141414] shrink-0">
                  Edit
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
