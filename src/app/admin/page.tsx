import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  IndianRupee,
  MessageCircle,
  Package,
  ShoppingBag,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { formatPrice, ORDER_STATUS_META } from "@/lib/format";
import type { Order, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const { supabase } = await requireAdmin();

  const thirtyDaysAgo = new Date(
    Date.now() - 30 * 24 * 60 * 60 * 1000
  ).toISOString();

  const [productsRes, ordersRes, eventsRes] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, in_stock, is_active, image_url, category"),
    supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("analytics_events")
      .select("event_type, product_id")
      .gte("created_at", thirtyDaysAgo),
  ]);

  const products = (productsRes.data as Pick<
    Product,
    "id" | "name" | "in_stock" | "is_active" | "image_url" | "category"
  >[]) || [];
  const orders = (ordersRes.data as Order[]) || [];
  const events = eventsRes.data || [];

  const confirmedStatuses = new Set(["confirmed", "packed", "shipped", "delivered"]);
  const confirmedRevenue = orders
    .filter((o) => confirmedStatuses.has(o.status))
    .reduce((sum, o) => sum + Number(o.total || 0), 0);

  const pendingOrders = orders.filter((o) => o.status === "pending").length;
  const activeProducts = products.filter((p) => p.is_active).length;
  const outOfStockCount = products.filter((p) => p.is_active && !p.in_stock).length;
  const waClicks = events.filter((e) => e.event_type === "whatsapp_enquiry").length;

  // Status counts
  const statusCounts: Record<string, number> = {
    pending: 0,
    confirmed: 0,
    packed: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };
  for (const o of orders) {
    statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
  }

  // Top viewed products
  const viewCounts = new Map<string, number>();
  for (const ev of events) {
    if (ev.event_type === "product_view" && ev.product_id) {
      viewCounts.set(ev.product_id, (viewCounts.get(ev.product_id) || 0) + 1);
    }
  }
  const topViewed = products
    .map((p) => ({ ...p, views: viewCounts.get(p.id) || 0 }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);

  const recentOrders = orders.slice(0, 8);

  const kpis = [
    {
      label: "Confirmed Revenue",
      value: formatPrice(confirmedRevenue),
      sub: "Confirmed → Delivered",
      icon: IndianRupee,
    },
    {
      label: "Pending Orders",
      value: String(pendingOrders),
      sub: `${orders.length} total orders`,
      icon: ShoppingBag,
    },
    {
      label: "Active Products",
      value: String(activeProducts),
      sub: outOfStockCount > 0 ? `${outOfStockCount} out of stock` : "All in stock",
      icon: outOfStockCount > 0 ? AlertTriangle : Package,
    },
    {
      label: "WhatsApp Enquiries",
      value: String(waClicks),
      sub: "Last 30 days",
      icon: MessageCircle,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#9A7F58]">
            Overview
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl text-[#141414] mt-0.5">
            Store Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/products"
            className="px-5 py-2.5 rounded-full bg-[#141414] text-[#FAF9F6] text-xs uppercase tracking-[0.14em] font-medium hover:bg-[#B89B72] transition-colors"
          >
            + Manage Products
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ label, value, sub, icon: Icon }) => (
          <div
            key={label}
            className="bg-white rounded-3xl p-5 border border-[#141414]/6 shadow-[0_10px_30px_-18px_rgba(20,20,20,0.12)]"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] uppercase tracking-[0.15em] text-[#5C5852]">
                {label}
              </span>
              <span className="w-8 h-8 rounded-full bg-[#F2EFE9] flex items-center justify-center text-[#9A7F58]">
                <Icon className="w-4 h-4" />
              </span>
            </div>
            <p className="font-serif-luxury text-3xl text-[#141414] tabular-nums">
              {value}
            </p>
            <p className="text-[11px] text-[#9A7F58] mt-1">{sub}</p>
          </div>
        ))}
      </div>

      {/* Order Pipeline */}
      <div className="bg-white rounded-3xl p-6 border border-[#141414]/6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif-luxury text-2xl">Order Pipeline</h2>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.14em] text-[#9A7F58] hover:text-[#141414]"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {Object.entries(ORDER_STATUS_META).map(([key, meta]) => (
            <div
              key={key}
              className="rounded-2xl bg-[#FAF9F6] border border-[#141414]/5 p-3 text-center"
            >
              <p className="text-[10px] uppercase tracking-[0.12em] text-[#5C5852]">
                {meta.label}
              </p>
              <p className="font-serif-luxury text-2xl text-[#141414] mt-1 tabular-nums">
                {statusCounts[key] || 0}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-[#141414]/6">
          <h2 className="font-serif-luxury text-2xl mb-4">Recent Orders</h2>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-[#5C5852] py-10 text-center">
              No WhatsApp orders yet. Once customers check out from your store,
              they will appear here automatically.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-[10px] uppercase tracking-[0.14em] text-[#5C5852] border-b border-[#141414]/8">
                    <th className="text-left pb-3">Order</th>
                    <th className="text-left pb-3">Customer</th>
                    <th className="text-left pb-3">Status</th>
                    <th className="text-right pb-3">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141414]/6">
                  {recentOrders.map((order) => {
                    const meta =
                      ORDER_STATUS_META[order.status] ||
                      ORDER_STATUS_META.pending;
                    return (
                      <tr key={order.id}>
                        <td className="py-3 font-medium">{order.order_code}</td>
                        <td className="py-3 text-[#5C5852]">
                          {order.customer_name}
                        </td>
                        <td className="py-3">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-[0.1em] border ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-3 text-right font-semibold tabular-nums">
                          {formatPrice(order.total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top Viewed Products */}
        <div className="bg-white rounded-3xl p-6 border border-[#141414]/6">
          <h2 className="font-serif-luxury text-2xl mb-4">Top Fragrances</h2>
          <div className="space-y-3">
            {topViewed.map((p) => (
              <div key={p.id} className="flex items-center gap-3">
                <img
                  src={p.image_url}
                  alt={p.name}
                  className="w-11 h-11 rounded-xl object-cover bg-[#F2EFE9]"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{p.name}</p>
                  <p className="text-[11px] text-[#5C5852]">{p.category}</p>
                </div>
                <span className="text-xs font-medium text-[#9A7F58] tabular-nums">
                  {p.views} views
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
