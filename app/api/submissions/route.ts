import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 20;

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const FIELDS = ["relationships","intentions","achievements","experiences","highlights","challenges","lessons","growth","rating"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function clean(value: unknown, limit = 1200) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const bucket = (globalThis as typeof globalThis & { __yearbookSubmissionLimits?: Map<string, number[]> }).__yearbookSubmissionLimits ?? new Map<string, number[]>();
  (globalThis as typeof globalThis & { __yearbookSubmissionLimits?: Map<string, number[]> }).__yearbookSubmissionLimits = bucket;
  const recent = (bucket.get(ip) || []).filter((time) => now - time < 60 * 60 * 1000);
  if (recent.length >= 5) return NextResponse.json({ error: "Too many submissions from this connection. Please try again later." }, { status: 429 });
  recent.push(now);
  bucket.set(ip, recent);

  const url = process.env.YEARBOOK_SHEETS_WEBHOOK_URL;
  const secret = process.env.YEARBOOK_SHEETS_SECRET;
  if (!url || !secret) return NextResponse.json({ error: "Yearbook research storage is not configured yet." }, { status: 503 });

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 60000) return NextResponse.json({ error: "This Yearbook is too large to submit." }, { status: 413 });
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "The submission could not be read." }, { status: 400 });
  }

  if (!isRecord(body) || body.consent !== true || !isRecord(body.answers) || !isRecord(body.annual)) {
    return NextResponse.json({ error: "Explicit research consent is required before saving answers." }, { status: 400 });
  }
  const year = clean(body.year, 4);
  if (!/^\d{4}$/.test(year)) return NextResponse.json({ error: "Choose a valid year." }, { status: 400 });

  const answers: Record<string, Record<string, string>> = {};
  for (const month of MONTHS) {
    const entry = isRecord(body.answers[month]) ? body.answers[month] as Record<string, unknown> : {};
    answers[month] = Object.fromEntries(FIELDS.map((field) => [field, clean(entry[field], field === "rating" ? 2 : 1200)]));
  }
  const annual = {
    reflection: clean(body.annual.reflection),
    proud: clean(body.annual.proud),
    surprise: clean(body.annual.surprise),
    next: clean(body.annual.next),
    rating: clean(body.annual.rating, 2),
  };
  const hasContent = Object.values(answers).some((entry) => FIELDS.some((field) => Boolean(entry[field]))) || Object.values(annual).some(Boolean);
  if (!hasContent) return NextResponse.json({ error: "Add at least one memory before submitting." }, { status: 400 });

  const submission = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    year,
    theme: clean(body.theme, 20),
    answers,
    annual,
  };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "append", secret, submission }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error("Sheets request failed.");
    const result = await response.json();
    if (!result || result.ok !== true) throw new Error("Sheets rejected the submission.");
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Yearbook research submission failed:", error);
    return NextResponse.json({ error: "We couldn't save this submission right now. Your Yearbook is still available on this device." }, { status: 503 });
  }
}
