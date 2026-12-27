import OrdersManager from "@/components/admin/OrdersManager";
import { requireAdmin } from "@/lib/auth";
import type { Order } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const { supabase } = await requireAdmin();

  const { data } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false })
    .limit(200);

  return <OrdersManager initialOrders={(data as Order[]) || []} />;
}
