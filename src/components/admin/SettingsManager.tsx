"use client";

import { useState } from "react";
import { KeyRound, Plus, Save, Trash2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { StoreSettings, Taxonomy } from "@/lib/types";

interface Props {
  initialSettings: StoreSettings;
  initialTaxonomies: Taxonomy[];
}

export default function SettingsManager({
  initialSettings,
  initialTaxonomies,
}: Props) {
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [taxonomies, setTaxonomies] = useState<Taxonomy[]>(initialTaxonomies);
  const [newCategory, setNewCategory] = useState("");
  const [newFamily, setNewFamily] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMessage, setPwMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? null : t)), 2600);
  };

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("store_settings")
        .update({
          brand_name: settings.brand_name,
          brand_tagline: settings.brand_tagline,
          whatsapp_number: settings.whatsapp_number.replace(/[^0-9]/g, ""),
          whatsapp_default_greeting: settings.whatsapp_default_greeting,
          announcement_text: settings.announcement_text,
          free_shipping_threshold: Number(settings.free_shipping_threshold) || 0,
          flat_shipping_fee: Number(settings.flat_shipping_fee) || 0,
          hero_eyebrow: settings.hero_eyebrow,
          hero_headline: settings.hero_headline,
          hero_subheadline: settings.hero_subheadline,
          hero_image_url: settings.hero_image_url,
          campaign_video_url: settings.campaign_video_url,
          campaign_poster_url: settings.campaign_poster_url,
          craft_headline: settings.craft_headline,
          craft_lead: settings.craft_lead,
          craft_body: settings.craft_body,
          craft_image_url: settings.craft_image_url,
          contact_phone_display: settings.contact_phone_display,
          contact_address: settings.contact_address,
          contact_hours: settings.contact_hours,
        })
        .eq("id", 1);

      if (error) {
        notify(`Error: ${error.message}`);
        return;
      }
      void fetch("/api/revalidate", { method: "POST" });
      notify("Store settings saved & live!");
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setPwMessage(null);
    if (newPassword.length < 10) {
      setPwMessage({
        type: "err",
        text: "Password must be at least 10 characters long.",
      });
      return;
    }
    if (
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword) ||
      !/[^A-Za-z0-9]/.test(newPassword)
    ) {
      setPwMessage({
        type: "err",
        text: "Include uppercase, lowercase, a number, and a symbol (e.g. @ # !).",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMessage({ type: "err", text: "Passwords do not match." });
      return;
    }

    setPwBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        setPwMessage({ type: "err", text: error.message });
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setPwMessage({
        type: "ok",
        text: "Admin password updated! Update your saved password in Safari / Chrome next login.",
      });
    } finally {
      setPwBusy(false);
    }
  }

  async function handleMediaUpload(
    field: "hero_image_url" | "craft_image_url" | "campaign_video_url" | "campaign_poster_url",
    file: File
  ) {
    setUploadingField(field);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
      const path = `store/${field}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("store-media")
        .upload(path, file, { upsert: true, contentType: file.type });

      if (error) {
        notify(`Upload failed: ${error.message}`);
        return;
      }
      const { data: pub } = supabase.storage
        .from("store-media")
        .getPublicUrl(path);
      setSettings((prev) => ({ ...prev, [field]: pub.publicUrl }));
      notify("Media uploaded! Click Save All Settings to publish.");
    } finally {
      setUploadingField(null);
    }
  }

  async function addTaxonomy(type: "category" | "family", rawName: string) {
    const name = rawName.trim();
    if (!name) return;
    const supabase = createClient();
    const { data, error } = await supabase
      .from("taxonomies")
      .insert({
        type,
        name,
        sort_order: taxonomies.filter((t) => t.type === type).length + 1,
      })
      .select("*")
      .single();
    if (error) {
      notify(`Error: ${error.message}`);
      return;
    }
    setTaxonomies((prev) => [...prev, data as Taxonomy]);
    if (type === "category") setNewCategory("");
    else setNewFamily("");
    void fetch("/api/revalidate", { method: "POST" });
    notify(`Added ${name}`);
  }

  async function deleteTaxonomy(id: string) {
    const previous = taxonomies;
    setTaxonomies((prev) => prev.filter((t) => t.id !== id));
    const supabase = createClient();
    const { error } = await supabase.from("taxonomies").delete().eq("id", id);
    if (error) {
      setTaxonomies(previous);
      notify(`Error: ${error.message}`);
      return;
    }
    void fetch("/api/revalidate", { method: "POST" });
    notify("Removed filter tag");
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#9A7F58]">
            Storefront Control
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl text-[#141414] mt-0.5">
            Settings & Content
          </h1>
        </div>
        <button
          type="submit"
          form="store-settings-form"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.15em] font-medium hover:bg-[#B89B72] transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving…" : "Save All Settings"}
        </button>
      </div>

      <form
        id="store-settings-form"
        onSubmit={handleSaveSettings}
        className="space-y-6"
      >
        {/* Brand & WhatsApp */}
        <section className="bg-white rounded-3xl p-6 border border-[#141414]/6 space-y-4">
          <h2 className="font-serif-luxury text-2xl">Brand & WhatsApp</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
                Brand Name
              </label>
              <input
                type="text"
                value={settings.brand_name}
                onChange={(e) =>
                  setSettings({ ...settings, brand_name: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
                WhatsApp Number (no + or spaces)
              </label>
              <input
                type="text"
                value={settings.whatsapp_number}
                onChange={(e) =>
                  setSettings({ ...settings, whatsapp_number: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
                Free Shipping Threshold (₹)
              </label>
              <input
                type="number"
                value={settings.free_shipping_threshold}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    free_shipping_threshold: Number(e.target.value),
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
                Flat Shipping Fee (₹ below threshold)
              </label>
              <input
                type="number"
                value={settings.flat_shipping_fee}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    flat_shipping_fee: Number(e.target.value),
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
              Announcement Bar Text
            </label>
            <input
              type="text"
              value={settings.announcement_text}
              onChange={(e) =>
                setSettings({ ...settings, announcement_text: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
            />
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
              Default WhatsApp Greeting
            </label>
            <input
              type="text"
              value={settings.whatsapp_default_greeting}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  whatsapp_default_greeting: e.target.value,
                })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
            />
          </div>
        </section>

        {/* Hero & Media */}
        <section
          id="media"
          className="bg-white rounded-3xl p-6 border border-[#141414]/6 space-y-4 scroll-mt-20"
        >
          <h2 className="font-serif-luxury text-2xl">Hero Banner & Video</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
                Hero Headline
              </label>
              <input
                type="text"
                value={settings.hero_headline}
                onChange={(e) =>
                  setSettings({ ...settings, hero_headline: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
                Hero Eyebrow
              </label>
              <input
                type="text"
                value={settings.hero_eyebrow}
                onChange={(e) =>
                  setSettings({ ...settings, hero_eyebrow: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] block mb-1">
              Hero Subheadline
            </label>
            <textarea
              rows={2}
              value={settings.hero_subheadline}
              onChange={(e) =>
                setSettings({ ...settings, hero_subheadline: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#141414]/8 space-y-2">
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#9A7F58]">
                Hero Banner Image
              </p>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#141414] text-white text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingField === "hero_image_url"
                  ? "Uploading…"
                  : "Upload Banner"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleMediaUpload("hero_image_url", f);
                  }}
                />
              </label>
              <p className="text-[10px] text-[#5C5852] truncate">
                {settings.hero_image_url}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#141414]/8 space-y-2">
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#9A7F58]">
                Campaign Video (MP4)
              </p>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#141414] text-white text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingField === "campaign_video_url"
                  ? "Uploading…"
                  : "Upload Video"}
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleMediaUpload("campaign_video_url", f);
                  }}
                />
              </label>
              <p className="text-[10px] text-[#5C5852] truncate">
                {settings.campaign_video_url}
              </p>
            </div>
          </div>
        </section>

        {/* Contact Info */}
        <section className="bg-white rounded-3xl p-6 border border-[#141414]/6 space-y-4">
          <h2 className="font-serif-luxury text-2xl">Contact Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              value={settings.contact_phone_display}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  contact_phone_display: e.target.value,
                })
              }
              placeholder="Display phone"
              className="px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
            />
            <input
              type="text"
              value={settings.contact_address}
              onChange={(e) =>
                setSettings({ ...settings, contact_address: e.target.value })
              }
              placeholder="Address"
              className="px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
            />
            <input
              type="text"
              value={settings.contact_hours}
              onChange={(e) =>
                setSettings({ ...settings, contact_hours: e.target.value })
              }
              placeholder="Business hours"
              className="px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
            />
          </div>
        </section>
      </form>

      {/* Categories & Families */}
      <section className="bg-white rounded-3xl p-6 border border-[#141414]/6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h2 className="font-serif-luxury text-2xl">Categories</h2>
          <div className="flex flex-wrap gap-2">
            {taxonomies
              .filter((t) => t.type === "category")
              .map((t) => (
                <span
                  key={t.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2EFE9] text-xs"
                >
                  {t.name}
                  <button
                    type="button"
                    onClick={() => deleteTaxonomy(t.id)}
                    className="text-rose-600"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="Add category (e.g. Gift Sets)"
              className="flex-1 px-3.5 py-2 rounded-full bg-[#FAF9F6] border border-[#141414]/12 text-xs"
            />
            <button
              type="button"
              onClick={() => addTaxonomy("category", newCategory)}
              className="px-4 py-2 rounded-full bg-[#141414] text-white text-xs"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-serif-luxury text-2xl">Fragrance Families</h2>
          <div className="flex flex-wrap gap-2">
            {taxonomies
              .filter((t) => t.type === "family")
              .map((t) => (
                <span
                  key={t.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2EFE9] text-xs"
                >
                  {t.name}
                  <button
                    type="button"
                    onClick={() => deleteTaxonomy(t.id)}
                    className="text-rose-600"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newFamily}
              onChange={(e) => setNewFamily(e.target.value)}
              placeholder="Add family (e.g. Oud)"
              className="flex-1 px-3.5 py-2 rounded-full bg-[#FAF9F6] border border-[#141414]/12 text-xs"
            />
            <button
              type="button"
              onClick={() => addTaxonomy("family", newFamily)}
              className="px-4 py-2 rounded-full bg-[#141414] text-white text-xs"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Admin Security / Password */}
      <section className="bg-white rounded-3xl p-6 border border-[#141414]/6 space-y-4">
        <div className="flex items-center gap-2.5">
          <KeyRound className="w-5 h-5 text-[#9A7F58]" />
          <h2 className="font-serif-luxury text-2xl">Admin Password</h2>
        </div>
        <p className="text-xs text-[#5C5852]">
          Use at least 10 characters with uppercase, lowercase, a number, and a
          symbol.
        </p>
        <form
          onSubmit={handlePasswordChange}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start"
        >
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New strong password"
            className="px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
          />
          <input
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            className="px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#141414]/12 text-sm"
          />
          <button
            type="submit"
            disabled={pwBusy}
            className="px-5 py-2.5 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.14em] font-medium hover:bg-[#B89B72] transition-colors disabled:opacity-50"
          >
            {pwBusy ? "Updating…" : "Update Password"}
          </button>
        </form>
        {pwMessage && (
          <p
            className={`text-xs rounded-xl px-3.5 py-2.5 border ${
              pwMessage.type === "ok"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
          >
            {pwMessage.text}
          </p>
        )}
      </section>

      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#141414] text-[#FAF9F6] text-xs shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
