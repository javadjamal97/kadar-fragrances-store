import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function getAdminContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, isAdmin: false, role: null };
  }

  const { data: adminRow } = await supabase
    .from("admin_users")
    .select("user_id, email, role")
    .eq("user_id", user.id)
    .maybeSingle();

  return {
    supabase,
    user,
    isAdmin: Boolean(adminRow),
    role: adminRow?.role ?? null,
  };
}

export async function requireAdmin() {
  const ctx = await getAdminContext();
  if (!ctx.user || !ctx.isAdmin) {
    redirect("/admin/login");
  }
  return ctx;
}
