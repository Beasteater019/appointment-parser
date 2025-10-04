import * as chrono from "chrono-node"
import { DateTime } from "luxon"

// Normalize "date_phrase" and "time_phrase" into ISO-like date/time strings for tz
export function normalizeToIST({ date_phrase, time_phrase }) {
  const tz = "Asia/Kolkata"

  // Build a combined phrase so chrono can parse with context
  const phrase = [date_phrase, time_phrase].filter(Boolean).join(" ")

  // Use current date as reference for "next Friday" etc.
  const ref = new Date()

  // Try to parse with chrono
  const parsed = chrono.parse(phrase || "", ref, { forwardDate: true })?.[0]
  if (!parsed) {
    return { normalized: null, normalization_confidence: 0.2 }
  }

  const jsDate = parsed.date()
  // Force to Asia/Kolkata
  const ist = DateTime.fromJSDate(jsDate, { zone: tz })
  if (!ist.isValid) {
    return { normalized: null, normalization_confidence: 0.2 }
  }

  // If time_phrase missing, try to extract time from parsed or default to 09:00
  const hasTime = !!time_phrase || parsed.start?.isCertain("hour") || parsed.start?.isCertain("minute")

  const final = hasTime ? ist : ist.set({ hour: 9, minute: 0 }) // default morning if not specified

  return {
    normalized: {
      date: final.toFormat("yyyy-LL-dd"),
      time: final.toFormat("HH:mm"),
      tz,
    },
    normalization_confidence: hasTime ? 0.9 : 0.75,
  }
}
