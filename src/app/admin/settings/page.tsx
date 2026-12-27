import SettingsManager from "@/components/admin/SettingsManager";
import { requireAdmin } from "@/lib/auth";
import { DEFAULT_SETTINGS } from "@/lib/data";
import type { StoreSettings, Taxonomy } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const { supabase } = await requireAdmin();

  const [settingsRes, taxRes] = await Promise.all([
    supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("taxonomies").select("*").order("sort_order", { ascending: true }),
  ]);

  const settings: StoreSettings = settingsRes.data
    ? { ...DEFAULT_SETTINGS, ...settingsRes.data }
    : DEFAULT_SETTINGS;

  return (
    <SettingsManager
      initialSettings={settings}
      initialTaxonomies={(taxRes.data as Taxonomy[]) || []}
    />
  );
}
