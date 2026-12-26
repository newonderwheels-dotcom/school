import { NextResponse } from "next/server";
import { seedSupabaseFromLocal } from "@/lib/photos-store";
import { getAdminAuth } from "@/lib/admin-auth";

export async function POST() {
  try {
    const auth = await getAdminAuth();
    if (!auth.authenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const result = await seedSupabaseFromLocal();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Seed failed" },
      { status: 500 }
    );
  }
}
