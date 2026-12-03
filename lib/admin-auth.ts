import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";

const COOKIE_NAME = "yearbook_admin";
const SESSION_TTL = 60 * 60 * 24 * 7;

function signature(value: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("ADMIN_SESSION_SECRET must be at least 32 characters.");
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function safeSecretCompare(provided: string, expected: string) {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createAdminSession() {
  const expires = Math.floor(Date.now() / 1000) + SESSION_TTL;
  const payload = String(expires);
  return { value: payload + "." + signature(payload), maxAge: SESSION_TTL };
}

export function hasAdminSession(request: NextRequest) {
  try {
    const token = request.cookies.get(COOKIE_NAME)?.value || "";
    const [expires, supplied] = token.split(".");
    if (!expires || !supplied || Number(expires) <= Math.floor(Date.now() / 1000)) return false;
    const expected = signature(expires);
    return safeSecretCompare(supplied, expected);
  } catch {
    return false;
  }
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
