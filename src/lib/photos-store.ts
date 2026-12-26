import fs from "fs/promises";
import os from "os";
import path from "path";
import crypto from "crypto";
import seedPhotos from "@/data/seedPhotos.json";
import type { PhotoItem, StoreStatus } from "@/types/photo";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), "hslc-school-data")
  : path.join(process.cwd(), "src", "data");
const LOCAL_STORE_PATH = path.join(DATA_DIR, "photos.runtime.json");
const LOCAL_UPLOADS_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), "hslc-school-uploads")
  : path.join(process.cwd(), "public", "uploads");

function getSeedPhotos(): PhotoItem[] {
  return (seedPhotos as PhotoItem[]).map((p, idx) => ({
    ...p,
    is_published: p.is_published ?? true,
    sort_order: typeof p.sort_order === "number" ? p.sort_order : idx,
  }));
}

async function readLocalStore(): Promise<PhotoItem[]> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.sort((a, b) => a.sort_order - b.sort_order);
    }
  } catch {
    // Never write to the filesystem during a read (Vercel/serverless filesystems are read-only).
  }
  return getSeedPhotos();
}

async function writeLocalStore(items: PhotoItem[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const normalized = [...items]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((item, idx) => ({ ...item, sort_order: idx }));
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(normalized, null, 2), "utf8");
}

export async function listPhotos(includeUnpublished = false): Promise<PhotoItem[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        let query = supabase
          .from("photos")
          .select("*")
          .order("sort_order", { ascending: true });
        if (!includeUnpublished) {
          query = query.eq("is_published", true);
        }
        const { data, error } = await query;
        if (!error && Array.isArray(data)) {
          if (data.length === 0 && !includeUnpublished) {
            // Graceful fallback to curated school photos before first DB seed
            return getSeedPhotos();
          }
          return data as PhotoItem[];
        }
      }
    } catch {
      // Fall back gracefully to bundled curated school photos if Supabase is unreachable
    }
  }

  const all = await readLocalStore();
  return includeUnpublished ? all : all.filter((p) => p.is_published !== false);
}

export async function getStoreStatus(): Promise<StoreStatus> {
  const photos = await listPhotos(true);
  const configured = isSupabaseConfigured();
  return {
    mode: configured ? "supabase" : "local",
    supabaseConfigured: configured,
    localAdminPasswordSet: Boolean(process.env.ADMIN_PASSWORD),
    totalPhotos: photos.length,
    publishedPhotos: photos.filter((p) => p.is_published).length,
    featuredPhotos: photos.filter((p) => p.is_featured && p.is_published).length,
  };
}

export async function createPhoto(
  input: Omit<PhotoItem, "id" | "sort_order" | "created_at" | "updated_at"> & {
    sort_order?: number;
  }
): Promise<PhotoItem> {
  if (isSupabaseConfigured()) {
    const supabase =
      createSupabaseServiceClient() || (await createSupabaseServerClient());
    if (!supabase) throw new Error("Supabase client unavailable.");
    const existing = await listPhotos(true);
    const nextOrder =
      typeof input.sort_order === "number" ? input.sort_order : existing.length;
    const { data, error } = await supabase
      .from("photos")
      .insert({
        title: input.title,
        subtitle: input.subtitle || "Alumni Archive",
        description: input.description || "",
        category: input.category || "Reunion",
        image_url: input.image_url,
        storage_path: input.storage_path || null,
        width: input.width || 1280,
        height: input.height || 854,
        aspect_ratio: input.aspect_ratio || 1.5,
        is_featured: Boolean(input.is_featured),
        is_published: input.is_published !== false,
        sort_order: nextOrder,
        year: input.year || "2026",
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as PhotoItem;
  }

  const all = await readLocalStore();
  const slug = input.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
  const newItem: PhotoItem = {
    ...input,
    id: `${slug || "photo"}-${crypto.randomBytes(3).toString("hex")}`,
    sort_order:
      typeof input.sort_order === "number" ? input.sort_order : all.length,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  all.push(newItem);
  await writeLocalStore(all);
  return newItem;
}

export async function updatePhoto(
  id: string,
  patch: Partial<Omit<PhotoItem, "id">>
): Promise<PhotoItem> {
  if (isSupabaseConfigured()) {
    const supabase =
      createSupabaseServiceClient() || (await createSupabaseServerClient());
    if (!supabase) throw new Error("Supabase client unavailable.");
    const { data, error } = await supabase
      .from("photos")
      .update(patch)
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as PhotoItem;
  }

  const all = await readLocalStore();
  const idx = all.findIndex((p) => p.id === id);
  if (idx === -1) throw new Error("Photo not found.");
  all[idx] = {
    ...all[idx],
    ...patch,
    id: all[idx].id,
    updated_at: new Date().toISOString(),
  };
  await writeLocalStore(all);
  return all[idx];
}

export async function deletePhoto(id: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase =
      createSupabaseServiceClient() || (await createSupabaseServerClient());
    if (!supabase) throw new Error("Supabase client unavailable.");
    const { data: existing } = await supabase
      .from("photos")
      .select("storage_path")
      .eq("id", id)
      .maybeSingle();
    const { error } = await supabase.from("photos").delete().eq("id", id);
    if (error) throw new Error(error.message);
    if (existing?.storage_path && !existing.storage_path.startsWith("school-photos/")) {
      await supabase.storage.from("school-photos").remove([existing.storage_path]);
    }
    return;
  }

  const all = await readLocalStore();
  const target = all.find((p) => p.id === id);
  if (!target) throw new Error("Photo not found.");
  const next = all.filter((p) => p.id !== id);
  await writeLocalStore(next);

  // Clean up locally uploaded file only (never touch original seed photos)
  if (target.image_url.startsWith("/uploads/")) {
    const safeName = path.basename(target.image_url);
    await fs.unlink(path.join(LOCAL_UPLOADS_DIR, safeName)).catch(() => {});
  }
}

export async function reorderPhotos(orderedIds: string[]): Promise<PhotoItem[]> {
  if (isSupabaseConfigured()) {
    const supabase =
      createSupabaseServiceClient() || (await createSupabaseServerClient());
    if (!supabase) throw new Error("Supabase client unavailable.");
    await Promise.all(
      orderedIds.map((id, idx) =>
        supabase.from("photos").update({ sort_order: idx }).eq("id", id)
      )
    );
    return listPhotos(true);
  }

  const all = await readLocalStore();
  const byId = new Map(all.map((p) => [p.id, p]));
  const reordered: PhotoItem[] = [];
  orderedIds.forEach((id, idx) => {
    const item = byId.get(id);
    if (item) {
      reordered.push({ ...item, sort_order: idx });
      byId.delete(id);
    }
  });
  for (const leftover of byId.values()) {
    reordered.push({ ...leftover, sort_order: reordered.length });
  }
  await writeLocalStore(reordered);
  return reordered;
}

export async function seedSupabaseFromLocal(): Promise<{ inserted: number }> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured in environment variables.");
  }
  const supabase =
    createSupabaseServiceClient() || (await createSupabaseServerClient());
  if (!supabase) throw new Error("Supabase client unavailable.");

  const { data: existing } = await supabase.from("photos").select("image_url");
  const existingUrls = new Set((existing || []).map((r) => r.image_url));
  const seed = getSeedPhotos().filter((p) => !existingUrls.has(p.image_url));

  if (seed.length === 0) return { inserted: 0 };

  const rows = seed.map((p) => ({
    title: p.title,
    subtitle: p.subtitle,
    description: p.description,
    category: p.category,
    image_url: p.image_url,
    storage_path: p.storage_path || null,
    width: p.width,
    height: p.height,
    aspect_ratio: p.aspect_ratio,
    is_featured: p.is_featured,
    is_published: p.is_published,
    sort_order: p.sort_order,
    year: p.year || "2026",
  }));

  const { error } = await supabase.from("photos").insert(rows);
  if (error) throw new Error(error.message);
  return { inserted: rows.length };
}

export async function uploadImageFile(file: File): Promise<{
  image_url: string;
  storage_path: string;
}> {
  const allowed = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
  if (!allowed.has(file.type)) {
    throw new Error("Only JPEG, PNG, WebP, and AVIF images are supported.");
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("Image must be 15 MB or smaller.");
  }

  const extMap: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
  };
  const ext = extMap[file.type] || "jpg";
  const filename = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;

  if (isSupabaseConfigured()) {
    const supabase =
      createSupabaseServiceClient() || (await createSupabaseServerClient());
    if (!supabase) throw new Error("Supabase client unavailable.");
    const storagePath = `uploads/${filename}`;
    const bytes = await file.arrayBuffer();
    const { error } = await supabase.storage
      .from("school-photos")
      .upload(storagePath, Buffer.from(bytes), {
        contentType: file.type,
        upsert: false,
      });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage
      .from("school-photos")
      .getPublicUrl(storagePath);
    return { image_url: data.publicUrl, storage_path: storagePath };
  }

  if (IS_VERCEL) {
    throw new Error(
      "Persistent image uploads on Vercel require Supabase Storage. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel Environment Variables."
    );
  }

  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  const bytes = await file.arrayBuffer();
  await fs.writeFile(path.join(LOCAL_UPLOADS_DIR, filename), Buffer.from(bytes));
  return {
    image_url: `/uploads/${filename}`,
    storage_path: `uploads/${filename}`,
  };
}
