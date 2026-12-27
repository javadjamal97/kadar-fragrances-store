"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatPrice, getStartingPrice, slugify } from "@/lib/format";
import type { Product } from "@/lib/types";

interface Props {
  initialProducts: Product[];
  categories: string[];
  families: string[];
}

interface VariantDraft {
  id?: string;
  size: string;
  price: string;
  compare_at_price: string;
  stock_qty: string;
  sku: string;
}

interface ProductFormState {
  id?: string;
  name: string;
  slug: string;
  subtitle: string;
  category: string;
  family: string;
  badge: string;
  aura_rgb: string;
  short_notes: string;
  description: string;
  image_url: string;
  longevity: string;
  sillage: string;
  top_notes: string;
  heart_notes: string;
  base_notes: string;
  in_stock: boolean;
  is_active: boolean;
  featured_order: string;
  variants: VariantDraft[];
}

function makeEmptyForm(categories: string[], families: string[]): ProductFormState {
  return {
    name: "",
    slug: "",
    subtitle: "Eau de Parfum · 50ml",
    category: categories[0] || "Men",
    family: families[0] || "Fresh",
    badge: "",
    aura_rgb: "194, 142, 78",
    short_notes: "",
    description: "",
    image_url: "",
    longevity: "8+ Hours",
    sillage: "Moderate to Strong",
    top_notes: "",
    heart_notes: "",
    base_notes: "",
    in_stock: true,
    is_active: true,
    featured_order: "10",
    variants: [
      { size: "50ml", price: "699", compare_at_price: "", stock_qty: "25", sku: "" },
    ],
  };
}

function productToForm(p: Product): ProductFormState {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    subtitle: p.subtitle || "",
    category: p.category,
    family: p.family,
    badge: p.badge || "",
    aura_rgb: p.aura_rgb || "194, 142, 78",
    short_notes: p.short_notes || "",
    description: p.description || "",
    image_url: p.image_url,
    longevity: p.longevity || "8+ Hours",
    sillage: p.sillage || "Moderate to Strong",
    top_notes: (p.pyramid?.top || []).join(", "),
    heart_notes: (p.pyramid?.heart || []).join(", "),
    base_notes: (p.pyramid?.base || []).join(", "),
    in_stock: p.in_stock,
    is_active: p.is_active,
    featured_order: String(p.featured_order ?? 100),
    variants:
      p.product_variants.length > 0
        ? p.product_variants.map((v) => ({
            id: v.id,
            size: v.size,
            price: String(v.price),
            compare_at_price:
              v.compare_at_price !== null ? String(v.compare_at_price) : "",
            stock_qty: String(v.stock_qty ?? 0),
            sku: v.sku || "",
          }))
        : [
            {
              size: "50ml",
              price: "699",
              compare_at_price: "",
              stock_qty: "25",
              sku: "",
            },
          ],
  };
}

function parseList(csv: string): string[] {
  return csv
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function ProductsManager({
  initialProducts,
  categories,
  families,
}: Props) {
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [categoryList, setCategoryList] = useState<string[]>(categories);
  const [familyList, setFamilyList] = useState<string[]>(families);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingFamily, setAddingFamily] = useState(false);
  const [newFamilyName, setNewFamilyName] = useState("");
  const [taxSaving, setTaxSaving] = useState<"category" | "family" | null>(null);

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(() =>
    makeEmptyForm(categories, families)
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const isNew = searchParams.get("new");
    const editId = searchParams.get("edit");
    if (isNew === "1") {
      setForm(makeEmptyForm(categoryList, familyList));
      setError(null);
      setModalOpen(true);
    } else if (editId) {
      const target = initialProducts.find((p) => p.id === editId);
      if (target) {
        setForm(productToForm(target));
        setError(null);
        setModalOpen(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, initialProducts]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? null : t)), 2600);
  };

  async function handleAddTaxonomy(type: "category" | "family") {
    const raw = type === "category" ? newCategoryName : newFamilyName;
    const clean = raw.trim();
    if (!clean) return;

    const currentList = type === "category" ? categoryList : familyList;
    const existing = currentList.find(
      (item) => item.toLowerCase() === clean.toLowerCase()
    );
    if (existing) {
      setForm((prev) => ({
        ...prev,
        [type === "category" ? "category" : "family"]: existing,
      }));
      if (type === "category") {
        setNewCategoryName("");
        setAddingCategory(false);
      } else {
        setNewFamilyName("");
        setAddingFamily(false);
      }
      notify(`Selected ${existing}`);
      return;
    }

    setTaxSaving(type);
    setError(null);
    try {
      const supabase = createClient();
      const { error: insErr } = await supabase.from("taxonomies").insert({
        type,
        name: clean,
        sort_order: currentList.length + 1,
        is_active: true,
      });

      if (insErr) {
        setError(`Could not add ${type}: ${insErr.message}`);
        return;
      }

      if (type === "category") {
        setCategoryList((prev) => [...prev, clean]);
        setForm((prev) => ({ ...prev, category: clean }));
        setNewCategoryName("");
        setAddingCategory(false);
      } else {
        setFamilyList((prev) => [...prev, clean]);
        setForm((prev) => ({ ...prev, family: clean }));
        setNewFamilyName("");
        setAddingFamily(false);
      }
      void fetch("/api/revalidate", { method: "POST" });
      notify(`Added "${clean}"!`);
    } finally {
      setTaxSaving(null);
    }
  }

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.family.toLowerCase().includes(q)
    );
  });

  async function refreshProducts() {
    const supabase = createClient();
    const { data } = await supabase
      .from("products")
      .select("*, product_variants(*)")
      .order("featured_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (data) {
      setProducts(
        (data as Product[]).map((p) => ({
          ...p,
          product_variants: [...(p.product_variants || [])].sort(
            (a, b) => a.sort_order - b.sort_order || a.price - b.price
          ),
        }))
      );
    }
  }

  function openNew() {
    setForm(makeEmptyForm(categories, families));
    setError(null);
    setModalOpen(true);
  }

  function openEdit(p: Product) {
    setForm(productToForm(p));
    setError(null);
    setModalOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);

    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const fileName = `${slugify(form.name || "product")}-${Date.now()}.${ext}`;
      const path = `products/${fileName}`;

      const { error: uploadErr } = await supabase.storage
        .from("product-media")
        .upload(path, file, { upsert: true, contentType: file.type });

      if (uploadErr) {
        setError(`Upload failed: ${uploadErr.message}`);
        return;
      }

      const { data: pub } = supabase.storage
        .from("product-media")
        .getPublicUrl(path);

      setForm((prev) => ({ ...prev, image_url: pub.publicUrl }));
      notify("Image uploaded!");
    } catch {
      setError("Failed to upload image.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.name.trim()) return setError("Product name is required.");
    if (!form.image_url.trim())
      return setError("Please upload or enter a product image URL.");
    if (form.variants.length === 0)
      return setError("Add at least one bottle size & price.");

    const cleanSlug = slugify(form.slug || form.name);
    if (!cleanSlug) return setError("Please enter a valid slug.");

    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        slug: cleanSlug,
        name: form.name.trim(),
        subtitle: form.subtitle.trim(),
        category: form.category,
        family: form.family,
        badge: form.badge.trim() || null,
        aura_rgb: form.aura_rgb.trim() || "194, 142, 78",
        short_notes: form.short_notes.trim(),
        description: form.description.trim(),
        image_url: form.image_url.trim(),
        longevity: form.longevity.trim() || "8+ Hours",
        sillage: form.sillage.trim() || "Moderate to Strong",
        pyramid: {
          top: parseList(form.top_notes),
          heart: parseList(form.heart_notes),
          base: parseList(form.base_notes),
        },
        in_stock: form.in_stock,
        is_active: form.is_active,
        featured_order: Number(form.featured_order) || 100,
      };

      let productId = form.id;

      if (productId) {
        const { error: updErr } = await supabase
          .from("products")
          .update(payload)
          .eq("id", productId);
        if (updErr) throw updErr;
      } else {
        const { data: inserted, error: insErr } = await supabase
          .from("products")
          .insert(payload)
          .select("id")
          .single();
        if (insErr) throw insErr;
        productId = inserted.id;
      }

      // Sync variants (replace cleanly for this product)
      await supabase
        .from("product_variants")
        .delete()
        .eq("product_id", productId);

      const variantRows = form.variants.map((v, idx) => ({
        product_id: productId,
        size: v.size.trim() || "50ml",
        price: Math.max(0, Math.round(Number(v.price) || 0)),
        compare_at_price:
          v.compare_at_price.trim() !== ""
            ? Math.max(0, Math.round(Number(v.compare_at_price)))
            : null,
        stock_qty: Math.max(0, Math.round(Number(v.stock_qty) || 0)),
        sku: v.sku.trim() || null,
        sort_order: idx,
      }));

      const { error: varErr } = await supabase
        .from("product_variants")
        .insert(variantRows);
      if (varErr) throw varErr;

      await refreshProducts();
      void fetch("/api/revalidate", { method: "POST" });
      setModalOpen(false);
      notify(form.id ? "Product updated!" : "New product added!");
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: string }).message)
          : "Could not save product.";
      setError(msg);
    } finally {
      setSaving(false);
    }
  }

  async function toggleField(p: Product, field: "in_stock" | "is_active") {
    const nextVal = !p[field];
    // Instant optimistic UI update
    setProducts((prev) =>
      prev.map((item) =>
        item.id === p.id ? { ...item, [field]: nextVal } : item
      )
    );
    notify(
      field === "in_stock"
        ? `${p.name} marked ${nextVal ? "In Stock" : "Out of Stock"}`
        : `${p.name} ${nextVal ? "visible on store" : "hidden from store"}`
    );

    const supabase = createClient();
    const { error: updErr } = await supabase
      .from("products")
      .update({ [field]: nextVal })
      .eq("id", p.id);
    if (updErr) {
      // Rollback on failure
      setProducts((prev) =>
        prev.map((item) =>
          item.id === p.id ? { ...item, [field]: !nextVal } : item
        )
      );
      notify(`Error: ${updErr.message}`);
      return;
    }
    void fetch("/api/revalidate", { method: "POST" });
  }

  async function handleDelete(p: Product) {
    if (!window.confirm(`Delete "${p.name}" permanently? This cannot be undone.`)) {
      return;
    }
    const previous = products;
    setProducts((prev) => prev.filter((item) => item.id !== p.id));
    notify(`Deleted ${p.name}`);

    const supabase = createClient();
    const { error: delErr } = await supabase
      .from("products")
      .delete()
      .eq("id", p.id);
    if (delErr) {
      setProducts(previous);
      notify(`Error: ${delErr.message}`);
      return;
    }
    void fetch("/api/revalidate", { method: "POST" });
  }

  function updateVariant(idx: number, key: keyof VariantDraft, val: string) {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) =>
        i === idx ? { ...v, [key]: val } : v
      ),
    }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#9A7F58]">
            Catalog
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl text-[#141414] mt-0.5">
            Products ({products.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.15em] font-medium hover:bg-[#B89B72] transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add New Product
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-[#5C5852] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search perfumes…"
          className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#141414]/10 text-sm focus:outline-none focus:border-[#B89B72]"
        />
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((p) => (
          <div
            key={p.id}
            className="bg-white rounded-3xl border border-[#141414]/6 p-4 flex flex-col gap-3 shadow-[0_10px_28px_-18px_rgba(20,20,20,0.12)]"
          >
            <div className="flex gap-3.5">
              <img
                src={p.image_url}
                alt={p.name}
                className="w-20 h-24 rounded-2xl object-cover bg-[#F2EFE9] shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#9A7F58]">
                  {p.category} · {p.family}
                </p>
                <h3 className="font-serif-luxury text-2xl leading-tight truncate">
                  {p.name}
                </h3>
                <p className="text-sm font-semibold mt-1 tabular-nums">
                  {p.product_variants.length > 1 ? "From " : ""}
                  {formatPrice(getStartingPrice(p.product_variants))}
                </p>
                <p className="text-[11px] text-[#5C5852] mt-0.5">
                  {p.product_variants.length} size
                  {p.product_variants.length === 1 ? "" : "s"} · Order #
                  {p.featured_order}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#141414]/6">
              <button
                type="button"
                onClick={() => toggleField(p, "in_stock")}
                className={`px-3 py-1.5 rounded-full text-[10px] uppercase tracking-[0.12em] font-medium border ${
                  p.in_stock
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-rose-50 text-rose-700 border-rose-200"
                }`}
              >
                {p.in_stock ? "In Stock" : "Out of Stock"}
              </button>

              <button
                type="button"
                onClick={() => toggleField(p, "is_active")}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[10px] uppercase tracking-[0.12em] font-medium border border-[#141414]/12 text-[#5C5852]"
              >
                {p.is_active ? (
                  <>
                    <Eye className="w-3 h-3" /> Visible
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3 h-3" /> Hidden
                  </>
                )}
              </button>

              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="p-2 rounded-full bg-[#F2EFE9] text-[#141414] hover:bg-[#141414] hover:text-white transition-colors"
                  aria-label="Edit product"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  className="p-2 rounded-full bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors"
                  aria-label="Delete product"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <div
            className="fixed inset-0 bg-[#141414]/55 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative bg-[#FAF9F6] rounded-[2rem] max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7F58]">
                  {form.id ? "Edit Fragrance" : "New Fragrance"}
                </p>
                <h2 className="font-serif-luxury text-3xl text-[#141414]">
                  {form.id ? form.name : "Add Product"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-full bg-[#F2EFE9] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              {/* Image upload */}
              <div className="flex flex-col sm:flex-row gap-4 items-start bg-white p-4 rounded-2xl border border-[#141414]/8">
                <div className="w-24 h-28 rounded-xl bg-[#F2EFE9] overflow-hidden shrink-0 flex items-center justify-center">
                  {form.image_url ? (
                    <img
                      src={form.image_url}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Upload className="w-6 h-6 text-[#9A7F58]" />
                  )}
                </div>
                <div className="flex-1 space-y-2 w-full">
                  <label className="text-[10px] uppercase tracking-[0.16em] text-[#5C5852] block">
                    Product Photo
                  </label>
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.14em] cursor-pointer hover:bg-[#B89B72] transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? "Uploading…" : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                      disabled={uploading}
                    />
                  </label>
                  <input
                    type="text"
                    value={form.image_url}
                    onChange={(e) =>
                      setForm({ ...form, image_url: e.target.value })
                    }
                    placeholder="Or paste image URL"
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        name: e.target.value,
                        slug: form.id ? form.slug : slugify(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    value={form.subtitle}
                    onChange={(e) =>
                      setForm({ ...form, subtitle: e.target.value })
                    }
                    placeholder="Eau de Parfum · 50ml"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm"
                  />
                </div>
                {/* Category with inline + Add New */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852]">
                      Category
                    </label>
                    <button
                      type="button"
                      onClick={() => setAddingCategory((v) => !v)}
                      className="text-[10px] uppercase tracking-[0.12em] font-semibold text-[#9A7F58] hover:text-[#141414]"
                    >
                      {addingCategory ? "Cancel" : "+ Add New"}
                    </button>
                  </div>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm"
                  >
                    {!categoryList.includes(form.category) && form.category && (
                      <option value={form.category}>{form.category}</option>
                    )}
                    {categoryList.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  {addingCategory && (
                    <div className="flex gap-1.5 pt-1">
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleAddTaxonomy("category");
                          }
                        }}
                        placeholder="e.g. Gift Sets, Attar"
                        autoFocus
                        className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#B89B72] text-xs focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={taxSaving === "category"}
                        onClick={() => void handleAddTaxonomy("category")}
                        className="px-3.5 py-2 rounded-xl bg-[#141414] text-[#FAF9F6] text-xs font-medium disabled:opacity-50"
                      >
                        {taxSaving === "category" ? "…" : "Add"}
                      </button>
                    </div>
                  )}
                </div>

                {/* Fragrance Family with inline + Add New */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852]">
                      Fragrance Family
                    </label>
                    <button
                      type="button"
                      onClick={() => setAddingFamily((v) => !v)}
                      className="text-[10px] uppercase tracking-[0.12em] font-semibold text-[#9A7F58] hover:text-[#141414]"
                    >
                      {addingFamily ? "Cancel" : "+ Add New"}
                    </button>
                  </div>
                  <select
                    value={form.family}
                    onChange={(e) => setForm({ ...form, family: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm"
                  >
                    {!familyList.includes(form.family) && form.family && (
                      <option value={form.family}>{form.family}</option>
                    )}
                    {familyList.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                  {addingFamily && (
                    <div className="flex gap-1.5 pt-1">
                      <input
                        type="text"
                        value={newFamilyName}
                        onChange={(e) => setNewFamilyName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleAddTaxonomy("family");
                          }
                        }}
                        placeholder="e.g. Oud, Citrus, Sweet"
                        autoFocus
                        className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#B89B72] text-xs focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={taxSaving === "family"}
                        onClick={() => void handleAddTaxonomy("family")}
                        className="px-3.5 py-2 rounded-xl bg-[#141414] text-[#FAF9F6] text-xs font-medium disabled:opacity-50"
                      >
                        {taxSaving === "family" ? "…" : "Add"}
                      </button>
                    </div>
                  )}
                </div>

                {/* Flexible Badge with quick chips */}
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block">
                    Badge (optional)
                  </label>
                  <input
                    type="text"
                    value={form.badge}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    placeholder="Type anything or tap below"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm"
                  />
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {["Signature", "Bestseller", "Classic", "Gourmand", "New", "Limited"].map(
                      (b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setForm({ ...form, badge: b })}
                          className={`px-2 py-0.5 rounded-full text-[10px] border transition-colors ${
                            form.badge === b
                              ? "bg-[#141414] text-white border-[#141414]"
                              : "bg-white text-[#5C5852] border-[#141414]/12"
                          }`}
                        >
                          {b}
                        </button>
                      )
                    )}
                    {form.badge && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, badge: "" })}
                        className="px-2 py-0.5 rounded-full text-[10px] text-rose-600 border border-rose-200 bg-rose-50"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={form.featured_order}
                    onChange={(e) =>
                      setForm({ ...form, featured_order: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm"
                  />
                  <p className="text-[10px] text-[#8B857C] mt-1">
                    Lower number shows first (1, 2, 3…)
                  </p>
                </div>

                {/* Longevity & Sillage */}
                <div>
                  <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
                    Longevity
                  </label>
                  <input
                    type="text"
                    value={form.longevity}
                    onChange={(e) =>
                      setForm({ ...form, longevity: e.target.value })
                    }
                    placeholder="8+ Hours"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
                    Sillage / Projection
                  </label>
                  <input
                    type="text"
                    value={form.sillage}
                    onChange={(e) =>
                      setForm({ ...form, sillage: e.target.value })
                    }
                    placeholder="Moderate to Strong"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm"
                  />
                </div>
              </div>

              {/* Card Glow Color Picker */}
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block">
                  Card Glow Color
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { label: "Amber", rgb: "194, 142, 78" },
                    { label: "Champagne", rgb: "184, 165, 118" },
                    { label: "Ocean", rgb: "120, 168, 198" },
                    { label: "Choco", rgb: "196, 134, 72" },
                    { label: "Rose", rgb: "204, 148, 136" },
                    { label: "Emerald", rgb: "98, 152, 128" },
                  ].map((c) => (
                    <button
                      key={c.rgb}
                      type="button"
                      onClick={() => setForm({ ...form, aura_rgb: c.rgb })}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] border transition-colors ${
                        form.aura_rgb === c.rgb
                          ? "bg-[#141414] text-white border-[#141414]"
                          : "bg-white text-[#5C5852] border-[#141414]/12"
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/40"
                        style={{ backgroundColor: `rgb(${c.rgb})` }}
                      />
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
                  Short Notes Summary
                </label>
                <input
                  type="text"
                  value={form.short_notes}
                  onChange={(e) =>
                    setForm({ ...form, short_notes: e.target.value })
                  }
                  placeholder="Bergamot · Sea Notes · Amber & Cedar"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#141414]/12 text-sm"
                />
              </div>

              {/* Variants */}
              <div className="bg-white rounded-2xl p-4 border border-[#141414]/8 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#9A7F58] font-semibold">
                    Sizes & Prices (₹)
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        variants: [
                          ...prev.variants,
                          {
                            size: "100ml",
                            price: "999",
                            compare_at_price: "",
                            stock_qty: "20",
                            sku: "",
                          },
                        ],
                      }))
                    }
                    className="text-xs font-medium text-[#141414] hover:text-[#B89B72]"
                  >
                    + Add Size
                  </button>
                </div>

                {form.variants.map((v, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center"
                  >
                    <input
                      type="text"
                      placeholder="Size (50ml)"
                      value={v.size}
                      onChange={(e) => updateVariant(idx, "size", e.target.value)}
                      className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="Price ₹"
                      value={v.price}
                      onChange={(e) =>
                        updateVariant(idx, "price", e.target.value)
                      }
                      className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="MRP (opt.)"
                      value={v.compare_at_price}
                      onChange={(e) =>
                        updateVariant(idx, "compare_at_price", e.target.value)
                      }
                      className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="Stock"
                      value={v.stock_qty}
                      onChange={(e) =>
                        updateVariant(idx, "stock_qty", e.target.value)
                      }
                      className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-xs"
                    />
                    <button
                      type="button"
                      disabled={form.variants.length <= 1}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.filter((_, i) => i !== idx),
                        }))
                      }
                      className="px-2 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs disabled:opacity-30"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              {/* Scent Pyramid */}
              <div className="bg-white rounded-2xl p-4 border border-[#141414]/8 space-y-3">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#9A7F58] font-semibold">
                  Scent Pyramid (comma-separated)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Top notes"
                    value={form.top_notes}
                    onChange={(e) =>
                      setForm({ ...form, top_notes: e.target.value })
                    }
                    className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Heart notes"
                    value={form.heart_notes}
                    onChange={(e) =>
                      setForm({ ...form, heart_notes: e.target.value })
                    }
                    className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Base notes"
                    value={form.base_notes}
                    onChange={(e) =>
                      setForm({ ...form, base_notes: e.target.value })
                    }
                    className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-5 items-center pt-1">
                <label className="inline-flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={form.in_stock}
                    onChange={(e) =>
                      setForm({ ...form, in_stock: e.target.checked })
                    }
                    className="rounded accent-[#141414]"
                  />
                  In Stock
                </label>
                <label className="inline-flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) =>
                      setForm({ ...form, is_active: e.target.checked })
                    }
                    className="rounded accent-[#141414]"
                  />
                  Visible on Storefront
                </label>
              </div>

              {error && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-[#141414]/15 text-xs uppercase tracking-[0.14em]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="px-6 py-2.5 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.15em] font-medium hover:bg-[#B89B72] transition-colors disabled:opacity-50"
                >
                  {saving ? "Saving…" : form.id ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#141414] text-[#FAF9F6] text-xs shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
