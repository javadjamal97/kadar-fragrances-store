import { Suspense } from "react";
import ProductsManager from "@/components/admin/ProductsManager";
import { requireAdmin } from "@/lib/auth";
import type { Product, Taxonomy } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const { supabase } = await requireAdmin();

  const [productsRes, taxRes] = await Promise.all([
    supabase
      .from("products")
      .select("*, product_variants(*)")
      .order("featured_order", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase.from("taxonomies").select("*").order("sort_order", { ascending: true }),
  ]);

  const products = ((productsRes.data as Product[]) || []).map((p) => ({
    ...p,
    product_variants: [...(p.product_variants || [])].sort(
      (a, b) => a.sort_order - b.sort_order || a.price - b.price
    ),
  }));

  const taxonomies = (taxRes.data as Taxonomy[]) || [];
  const categories = taxonomies
    .filter((t) => t.type === "category")
    .map((t) => t.name);
  const families = taxonomies
    .filter((t) => t.type === "family")
    .map((t) => t.name);

  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#5C5852]">Loading perfumes…</div>}>
      <ProductsManager
        initialProducts={products}
        categories={categories.length ? categories : ["Men", "Women", "Unisex"]}
        families={
          families.length ? families : ["Woody", "Fresh", "Oriental", "Floral"]
        }
      />
    </Suspense>
  );
}
