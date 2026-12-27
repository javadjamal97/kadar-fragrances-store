"use client";

import { useState } from "react";
import { MessageCircle, Search, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  buildWhatsAppUrl,
  formatPrice,
  ORDER_STATUS_META,
} from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";

interface Props {
  initialOrders: Order[];
}

export default function OrdersManager({ initialOrders }: Props) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? null : t)), 2600);
  };

  const filtered = orders.filter((o) => {
    if (statusFilter !== "all" && o.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      o.order_code.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      (o.customer_phone || "").toLowerCase().includes(q) ||
      (o.customer_city || "").toLowerCase().includes(q)
    );
  });

  async function updateStatus(order: Order, nextStatus: OrderStatus) {
    const prevStatus = order.status;
    // Instant optimistic update
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
    );
    notify(`${order.order_code} → ${ORDER_STATUS_META[nextStatus].label}`);

    const supabase = createClient();
    const { error } = await supabase
      .from("orders")
      .update({ status: nextStatus })
      .eq("id", order.id);

    if (error) {
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: prevStatus } : o))
      );
      notify(`Error: ${error.message}`);
    }
  }

  async function saveInternalNotes(order: Order, notes: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from("orders")
      .update({ internal_notes: notes.trim() || null })
      .eq("id", order.id);
    if (!error) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id ? { ...o, internal_notes: notes } : o
        )
      );
      notify(`Notes saved for ${order.order_code}`);
    } else {
      notify(`Error: ${error.message}`);
    }
  }

  async function deleteOrder(order: Order) {
    if (!window.confirm(`Delete order ${order.order_code}?`)) return;
    const previous = orders;
    setOrders((prev) => prev.filter((o) => o.id !== order.id));
    notify(`Deleted ${order.order_code}`);

    const supabase = createClient();
    const { error } = await supabase.from("orders").delete().eq("id", order.id);
    if (error) {
      setOrders(previous);
      notify(`Error: ${error.message}`);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#9A7F58]">
          WhatsApp Checkout
        </p>
        <h1 className="font-serif-luxury text-3xl sm:text-4xl text-[#141414] mt-0.5">
          Orders ({orders.length})
        </h1>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#5C5852] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, customer, phone…"
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#141414]/10 text-sm focus:outline-none focus:border-[#B89B72]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {["all", ...Object.keys(ORDER_STATUS_META)].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`shrink-0 px-3.5 py-2 rounded-full text-[11px] uppercase tracking-[0.12em] font-medium border transition-colors ${
                statusFilter === s
                  ? "bg-[#141414] text-[#FAF9F6] border-[#141414]"
                  : "bg-white text-[#5C5852] border-[#141414]/10"
              }`}
            >
              {s === "all" ? "All" : ORDER_STATUS_META[s].label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#141414]/6 text-sm text-[#5C5852]">
          No orders found matching this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const meta =
              ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
            const waReplyUrl = order.customer_phone
              ? buildWhatsAppUrl(
                  order.customer_phone,
                  meta.waTemplate(order.order_code, order.customer_name)
                )
              : null;

            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl p-5 sm:p-6 border border-[#141414]/6 shadow-[0_10px_28px_-18px_rgba(20,20,20,0.1)] space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-serif-luxury text-2xl text-[#141414]">
                        {order.order_code}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-[0.12em] border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C5852] mt-1">
                      <strong>{order.customer_name}</strong>
                      {order.customer_phone ? ` · ${order.customer_phone}` : ""}
                      {order.customer_city ? ` · ${order.customer_city}` : ""}
                    </p>
                    {order.customer_address && (
                      <p className="text-xs text-[#5C5852] mt-0.5">
                        Address: {order.customer_address}
                      </p>
                    )}
                    {order.customer_notes && (
                      <p className="text-xs text-[#9A7F58] mt-0.5">
                        Note: “{order.customer_notes}”
                      </p>
                    )}
                  </div>

                  <div className="text-right">
                    <p className="font-serif-luxury text-2xl tabular-nums">
                      {formatPrice(order.total)}
                    </p>
                    <p className="text-[11px] text-[#5C5852]">
                      {new Date(order.created_at).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>

                {/* Items */}
                {order.order_items && order.order_items.length > 0 && (
                  <div className="bg-[#FAF9F6] rounded-2xl p-3.5 space-y-1.5">
                    {order.order_items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-xs"
                      >
                        <span>
                          <strong>{item.product_name}</strong> ({item.variant_size})
                          × {item.quantity}
                        </span>
                        <span className="tabular-nums font-medium">
                          {formatPrice(item.line_total)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Controls */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#141414]/6">
                  <select
                    value={order.status}
                    onChange={(e) =>
                      updateStatus(order, e.target.value as OrderStatus)
                    }
                    className="px-3.5 py-2 rounded-full bg-[#FAF9F6] border border-[#141414]/15 text-xs uppercase tracking-[0.12em] font-medium"
                  >
                    {Object.entries(ORDER_STATUS_META).map(([key, m]) => (
                      <option key={key} value={key}>
                        {m.label}
                      </option>
                    ))}
                  </select>

                  {waReplyUrl && (
                    <a
                      href={waReplyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#25D366] text-white text-xs uppercase tracking-[0.12em] font-medium hover:opacity-90"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Reply on WhatsApp
                    </a>
                  )}

                  <input
                    type="text"
                    defaultValue={order.internal_notes || ""}
                    placeholder="Internal note (press Enter to save)…"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void saveInternalNotes(
                          order,
                          (e.target as HTMLInputElement).value
                        );
                      }
                    }}
                    className="flex-1 min-w-[180px] px-3.5 py-2 rounded-full bg-[#FAF9F6] border border-[#141414]/10 text-xs"
                  />

                  <button
                    type="button"
                    onClick={() => deleteOrder(order)}
                    className="p-2 rounded-full bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors"
                    aria-label="Delete order"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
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
