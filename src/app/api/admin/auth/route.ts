import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createLocalSessionToken,
  getAdminAuth,
  verifyLocalPassword,
} from "@/lib/admin-auth";
import { getStoreStatus } from "@/lib/photos-store";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export async function GET() {
  const [auth, status] = await Promise.all([getAdminAuth(), getStoreStatus()]);
  return NextResponse.json({ auth, status });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (isSupabaseConfigured()) {
      const email = String(body.email || "").trim();
      const password = String(body.password || "");
      if (!email || !password) {
        return NextResponse.json(
          { error: "Email and password are required." },
          { status: 400 }
        );
      }
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Supabase unavailable." },
          { status: 500 }
        );
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error || !data.user) {
        return NextResponse.json(
          { error: error?.message || "Invalid credentials." },
          { status: 401 }
        );
      }
      return NextResponse.json({
        authenticated: true,
        mode: "supabase",
        userEmail: data.user.email,
      });
    }

    // Local mode fallback
    if (!process.env.ADMIN_PASSWORD) {
      return NextResponse.json(
        {
          error:
            "Admin credentials are not configured. Add NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY (recommended) or ADMIN_PASSWORD in .env.local and restart the server.",
        },
        { status: 400 }
      );
    }

    const password = String(body.password || "");
    if (!verifyLocalPassword(password)) {
      return NextResponse.json(
        { error: "Incorrect admin password." },
        { status: 401 }
      );
    }

    const token = createLocalSessionToken();
    const res = NextResponse.json({
      authenticated: true,
      mode: "local",
      userEmail: "local-admin",
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sign-in failed." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
