export const PHOTO_CATEGORIES = [
  "All",
  "Reunion",
  "Heritage",
  "Cultural",
  "Ceremony",
  "Awards",
  "Fellowship",
] as const;

export type PhotoCategory = (typeof PHOTO_CATEGORIES)[number];

export interface PhotoItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  image_url: string;
  storage_path?: string | null;
  width: number;
  height: number;
  aspect_ratio: number;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  year?: string;
  created_at?: string;
  updated_at?: string;
  source_file?: string;
}

export interface StoreStatus {
  mode: "supabase" | "local";
  supabaseConfigured: boolean;
  localAdminPasswordSet: boolean;
  totalPhotos: number;
  publishedPhotos: number;
  featuredPhotos: number;
}
