import crypto from "crypto";
import { cookies } from "next/headers";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

const SESSION_COOKIE_NAME = "hslc_admin_session";

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    crypto
      .createHash("sha256")
      .update(`${process.env.ADMIN_PASSWORD || ""}-hslc-1990-local-key`)
      .digest("hex")
  );
}

export function createLocalSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: "admin", iat: Date.now() })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyLocalSessionToken(token: string | undefined): boolean {
  if (!token || !token.includes(".")) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length) return false;
  if (!crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    // 7-day session TTL
    return (
      parsed.role === "admin" &&
      typeof parsed.iat === "number" &&
      Date.now() - parsed.iat < 7 * 24 * 60 * 60 * 1000
    );
  } catch {
    return false;
  }
}

export function verifyLocalPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface AdminAuthResult {
  authenticated: boolean;
  mode: "supabase" | "local";
  userEmail?: string | null;
}

export async function getAdminAuth(): Promise<AdminAuthResult> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          return {
            authenticated: true,
            mode: "supabase",
            userEmail: user.email,
          };
        }
      }
    } catch {
      // Invalid/unreachable Supabase config must never crash /admin rendering
    }
    return { authenticated: false, mode: "supabase", userEmail: null };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return {
    authenticated: verifyLocalSessionToken(token),
    mode: "local",
    userEmail: verifyLocalSessionToken(token) ? "local-admin" : null,
  };
}

export { SESSION_COOKIE_NAME };
