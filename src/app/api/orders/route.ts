import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createOrderSchema } from "@/lib/validation";
import { buildWhatsAppUrl, formatPrice } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid order details" },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const data = parsed.data;

    // Run order creation RPC and store settings lookup in parallel to halve latency
    const [rpcRes, settingsRes] = await Promise.all([
      supabase.rpc("create_whatsapp_order", {
        p_customer_name: data.customerName,
        p_customer_phone: data.customerPhone || null,
        p_customer_city: data.customerCity || null,
        p_customer_address: data.customerAddress || null,
        p_customer_notes: data.customerNotes || null,
        p_source: data.source,
        p_items: data.items,
      }),
      supabase
        .from("store_settings")
        .select("brand_name, whatsapp_number, currency_symbol, currency_locale")
        .eq("id", 1)
        .maybeSingle(),
    ]);

    if (rpcRes.error) {
      return NextResponse.json(
        { error: rpcRes.error.message || "Could not create order" },
        { status: 400 }
      );
    }

    const rpcResult = rpcRes.data;
    const settings = settingsRes.data;

    const symbol = settings?.currency_symbol || "₹";
    const locale = settings?.currency_locale || "en-IN";
    const waNumber = settings?.whatsapp_number || "919633787764";
    const brandName = settings?.brand_name || "KADAR FRAGRANCES";

    const items = (rpcResult.items || []) as Array<{
      productName: string;
      size: string;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
    }>;

    const lines = [
      `Hello ${brandName}! I would like to place an order.`,
      ``,
      `*Order ID:* ${rpcResult.orderCode}`,
      `*Items:*`,
      ...items.map(
        (it) =>
          `• ${it.productName} (${it.size}) × ${it.quantity} — ${formatPrice(
            it.lineTotal,
            symbol,
            locale
          )}`
      ),
      ``,
      `*Subtotal:* ${formatPrice(rpcResult.subtotal, symbol, locale)}`,
      `*Shipping:* ${
        rpcResult.shippingFee === 0
          ? "FREE"
          : formatPrice(rpcResult.shippingFee, symbol, locale)
      }`,
      `*Total:* ${formatPrice(rpcResult.total, symbol, locale)}`,
      ``,
      `*Name:* ${data.customerName}`,
      data.customerPhone ? `*Phone:* ${data.customerPhone}` : null,
      data.customerCity ? `*City:* ${data.customerCity}` : null,
      data.customerAddress ? `*Address:* ${data.customerAddress}` : null,
      data.customerNotes ? `*Notes:* ${data.customerNotes}` : null,
    ].filter((l) => l !== null);

    const whatsappUrl = buildWhatsAppUrl(waNumber, lines.join("\n"));

    return NextResponse.json({
      ...rpcResult,
      whatsappUrl,
    });
  } catch (err) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json(
      { error: "Unable to process order right now" },
      { status: 500 }
    );
  }
}
