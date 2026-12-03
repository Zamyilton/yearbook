import { NextRequest, NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const maxDuration = 20;

async function sheetRequest(payload: Record<string, unknown>) {
  const url = process.env.YEARBOOK_SHEETS_WEBHOOK_URL;
  const secret = process.env.YEARBOOK_SHEETS_SECRET;
  if (!url || !secret) throw new Error("Google Sheets is not connected yet. Complete the setup in the project README.");
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, secret }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Google Sheets could not be reached. Check the Apps Script deployment.");
  const result = await response.json();
  if (!result || result.ok !== true) throw new Error(typeof result?.error === "string" ? result.error : "Google Sheets returned an unexpected response.");
  return result;
}

export async function GET(request: NextRequest) {
  if (!hasAdminSession(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const result = await sheetRequest({ action: "list" });
    return NextResponse.json({ submissions: Array.isArray(result.submissions) ? result.submissions : [] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load submissions." }, { status: 503 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!hasAdminSession(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  let id = "";
  try {
    const body = await request.json();
    id = typeof body.id === "string" ? body.id : "";
  } catch {}
  if (!id || id.length > 80) return NextResponse.json({ error: "A valid submission ID is required." }, { status: 400 });
  try {
    await sheetRequest({ action: "delete", id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to delete submission." }, { status: 503 });
  }
}
