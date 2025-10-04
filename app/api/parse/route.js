import { NextResponse } from "next/server"
import { ocrFromImageBuffer, ocrFromTypedText } from "@/lib/pipeline/ocr"
import { extractEntities } from "@/lib/pipeline/entities"
import { normalizeToIST } from "@/lib/pipeline/normalize"

export const dynamic = "force-dynamic"

export async function POST(req) {
  try {
    const form = await req.formData()
    const typed = form.get("text")
    const image = form.get("image")

    // Step 1: OCR/Text Extraction
    let raw
    if (typed && String(typed).trim().length > 0) {
      raw = ocrFromTypedText(String(typed))
    } else if (image && typeof image.arrayBuffer === "function") {
      const buf = Buffer.from(await image.arrayBuffer())
      raw = await ocrFromImageBuffer(buf)
    } else {
      return NextResponse.json({ error: "Provide text or image" }, { status: 400 })
    }
    const rawResp = { ...raw }

    // Step 2: Entity Extraction
    const entitiesResp = extractEntities(raw.raw_text)

    // Step 3: Normalization (Asia/Kolkata)
    const normalizedResp = normalizeToIST(entitiesResp.entities || {})

    // Guardrail: require department + date + time normalized
    const missing =
      !entitiesResp.entities?.department || !normalizedResp.normalized?.date || !normalizedResp.normalized?.time

    if (missing) {
      return NextResponse.json(
        {
          raw: rawResp,
          entitiesResp,
          normalizedResp,
          status: "needs_clarification",
          message: "Ambiguous date/time or department",
        },
        { status: 200 },
      )
    }

    // Step 4: Final Appointment JSON
    const finalAppointment = {
      department: entitiesResp.entities.department,
      date: normalizedResp.normalized.date,
      time: normalizedResp.normalized.time,
      tz: normalizedResp.normalized.tz,
    }

    const finalResp = { appointment: finalAppointment, status: "ok" }

    // Return full pipeline for UI display
    return NextResponse.json(
      {
        raw: rawResp,
        entities: entitiesResp.entities,
        entitiesResp,
        normalized: normalizedResp.normalized,
        normalizedResp,
        appointment: finalAppointment,
        finalResp,
        status: "ok",
      },
      { status: 200 },
    )
  } catch (e) {
    console.error("[/api/parse] error:", e)
    return NextResponse.json({ error: e.message || "Server error" }, { status: 500 })
  }
}
