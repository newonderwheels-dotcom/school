import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { reorderPhotos } from "@/lib/photos-store";
import { getAdminAuth } from "@/lib/admin-auth";

const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export async function POST(req: NextRequest) {
  try {
    const auth = await getAdminAuth();
    if (!auth.authenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reorder payload" }, { status: 400 });
    }
    const photos = await reorderPhotos(parsed.data.orderedIds);
    return NextResponse.json({ photos });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Reorder failed" },
      { status: 500 }
    );
  }
}
