import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { analyticsEventSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = analyticsEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const supabase = await createClient();
    await supabase.from("analytics_events").insert({
      event_type: parsed.data.event_type,
      product_id: parsed.data.product_id ?? null,
      metadata: parsed.data.metadata ?? {},
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
