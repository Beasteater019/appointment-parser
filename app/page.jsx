/* eslint-disable react/no-unescaped-entities */
"use client"

import { useState } from "react"
import useSWR from "swr"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

// Simple SWR fetcher
const fetcher = (url) => fetch(url).then((r) => r.json())

function JsonPreview({ title, data }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <pre className="text-xs leading-6 overflow-auto bg-muted p-3 rounded-md">
          {JSON.stringify(data ?? {}, null, 2)}
        </pre>
      </CardContent>
    </Card>
  )
}

export default function HomePage() {
  const [text, setText] = useState("")
  const [imageFile, setImageFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState("")
  const { data: appointments, mutate } = useSWR("/api/appointments", fetcher)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setResult(null)
    setLoading(true)
    try {
      const form = new FormData()
      if (text.trim()) form.append("text", text.trim())
      if (imageFile) form.append("image", imageFile)
      const res = await fetch("/api/parse", { method: "POST", body: form })
      const json = await res.json()
      if (!res.ok) {
        setError(json?.error || "Failed to parse input")
      } else {
        setResult(json)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const onSave = async () => {
    if (!result?.appointment) return
    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        raw_text: result?.raw?.raw_text,
        entities: result?.entities,
        normalized: result?.normalized,
        appointment: result?.appointment,
      }),
    })
    if (res.ok) {
      await mutate()
    }
  }

  return (
    <main className="container mx-auto max-w-5xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-2xl md:text-3xl font-semibold text-balance">
          Appointment Parser (MERN) — OCR → Entities → Normalization → JSON
        </h1>
        <p className="text-sm text-muted-foreground mt-2">
          Supports typed text or uploaded images. Normalizes to Asia/Kolkata timezone and stores confirmed appointments
          in MongoDB.
        </p>
      </header>

      <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-sm">1) Type a request (text)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g., Book dentist next Friday at 3pm"
              className="min-h-32"
            />
            <p className="text-xs text-muted-foreground">Example: {"Book dentist next Friday at 3pm"}</p>
          </CardContent>
        </Card>

        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-sm">2) Or upload a noisy image</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} />
            <p className="text-xs text-muted-foreground">Example: {"book dentist nxt Friday @ 3 pm"}</p>
          </CardContent>
        </Card>

        <div className="md:col-span-2 flex items-center gap-3">
          <Button type="submit" disabled={loading} className={cn(loading && "opacity-70")}>
            {loading ? "Running pipeline..." : "Run Pipeline"}
          </Button>
          {result?.status === "ok" && (
            <Button variant="secondary" onClick={onSave}>
              Save to DB
            </Button>
          )}
          {result?.status === "needs_clarification" && (
            <span className="text-amber-600 text-sm">
              Needs clarification: {result?.message || "Ambiguous date/time or department"}
            </span>
          )}
          {error && <span className="text-destructive text-sm">{error}</span>}
        </div>
      </form>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mt-6">
        <JsonPreview title="Step 1 — OCR/Text Extraction" data={result?.raw} />
        <JsonPreview title="Step 2 — Entity Extraction" data={result?.entitiesResp} />
        <JsonPreview title="Step 3 — Normalization (Asia/Kolkata)" data={result?.normalizedResp} />
        <JsonPreview title="Step 4 — Final Appointment JSON" data={result?.finalResp} />
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold mb-3">Saved Appointments</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {(appointments?.items ?? []).map((a) => (
            <Card key={a._id}>
              <CardHeader>
                <CardTitle className="text-sm">{a.appointment?.department || "Appointment"}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm">
                <div className="grid gap-1">
                  <div>
                    <b>Date:</b> {a.appointment?.date}
                  </div>
                  <div>
                    <b>Time:</b> {a.appointment?.time}
                  </div>
                  <div>
                    <b>TZ:</b> {a.appointment?.tz}
                  </div>
                  <div className="text-xs text-muted-foreground break-words">
                    <b>Raw:</b> {a.raw_text}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </main>
  )
}
