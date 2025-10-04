import { NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const db = await getDb()
    const items = await db.collection("appointments").find({}).sort({ createdAt: -1 }).limit(25).toArray()
    return NextResponse.json({ items })
  } catch (e) {
    console.error("[/api/appointments] GET error:", e)
    return NextResponse.json({ items: [], error: e.message }, { status: 200 })
  }
}

export async function POST(req) {
  try {
    const body = await req.json()
    const doc = {
      raw_text: body?.raw_text || "",
      entities: body?.entities || {},
      normalized: body?.normalized || {},
      appointment: body?.appointment || {},
      createdAt: new Date(),
    }
    const db = await getDb()
    const res = await db.collection("appointments").insertOne(doc)
    return NextResponse.json({ insertedId: res.insertedId, ok: true })
  } catch (e) {
    console.error("[/api/appointments] POST error:", e)
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}
