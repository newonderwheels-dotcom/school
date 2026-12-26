import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createPhoto,
  getStoreStatus,
  listPhotos,
} from "@/lib/photos-store";
import { getAdminAuth } from "@/lib/admin-auth";

const createPhotoSchema = z.object({
  title: z.string().min(1).max(160),
  subtitle: z.string().max(120).optional().default("Alumni Archive"),
  description: z.string().max(2000).optional().default(""),
  category: z.string().min(1).max(60).optional().default("Reunion"),
  image_url: z.string().min(1),
  storage_path: z.string().nullable().optional(),
  width: z.number().int().positive().optional().default(1280),
  height: z.number().int().positive().optional().default(854),
  aspect_ratio: z.number().positive().optional().default(1.5),
  is_featured: z.boolean().optional().default(false),
  is_published: z.boolean().optional().default(true),
  sort_order: z.number().int().nonnegative().optional(),
  year: z.string().max(20).optional().default("2026"),
});

export async function GET(req: NextRequest) {
  try {
    const wantAll = req.nextUrl.searchParams.get("all") === "1";
    let includeUnpublished = false;
    if (wantAll) {
      const auth = await getAdminAuth();
      if (!auth.authenticated) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      includeUnpublished = true;
    }
    const [photos, status] = await Promise.all([
      listPhotos(includeUnpublished),
      getStoreStatus(),
    ]);
    return NextResponse.json({ photos, status });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load photos" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAdminAuth();
    if (!auth.authenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const parsed = createPhotoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid photo data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const photo = await createPhoto(parsed.data);
    return NextResponse.json({ photo }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create photo" },
      { status: 500 }
    );
  }
}
