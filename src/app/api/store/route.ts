import { NextResponse } from "next/server";
import { getStoreData } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getStoreData();
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/store error:", err);
    return NextResponse.json({ error: "Failed to load store data" }, { status: 500 });
  }
}
