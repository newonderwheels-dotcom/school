-- =============================================================================
-- Sapatgram College · HSLC Alumni Association 1990 — Supabase Schema & Storage
-- Run this script once in Supabase Dashboard → SQL Editor
-- =============================================================================

-- 1. Create photos table
CREATE TABLE IF NOT EXISTS public.photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT 'Alumni Archive',
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Reunion',
  image_url TEXT NOT NULL,
  storage_path TEXT,
  width INTEGER DEFAULT 1280,
  height INTEGER DEFAULT 854,
  aspect_ratio DOUBLE PRECISION DEFAULT 1.5,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  year TEXT DEFAULT '2026',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Helpful indexes
CREATE INDEX IF NOT EXISTS idx_photos_sort_order ON public.photos (sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_photos_featured ON public.photos (is_featured, is_published);
CREATE INDEX IF NOT EXISTS idx_photos_category ON public.photos (category);

-- 3. Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_photos_updated_at ON public.photos;
CREATE TRIGGER trg_photos_updated_at
  BEFORE UPDATE ON public.photos
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4. Row Level Security (RLS)
ALTER TABLE public.photos ENABLE ROW LEVEL SECURITY;

-- Anyone (public website) can read published photos
DROP POLICY IF EXISTS "Public can read published photos" ON public.photos;
CREATE POLICY "Public can read published photos"
  ON public.photos
  FOR SELECT
  USING (is_published = true);

-- Authenticated admins can read all photos (including drafts)
DROP POLICY IF EXISTS "Authenticated admins can read all photos" ON public.photos;
CREATE POLICY "Authenticated admins can read all photos"
  ON public.photos
  FOR SELECT
  TO authenticated
  USING (true);

-- Authenticated admins can insert photos
DROP POLICY IF EXISTS "Authenticated admins can insert photos" ON public.photos;
CREATE POLICY "Authenticated admins can insert photos"
  ON public.photos
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Authenticated admins can update photos
DROP POLICY IF EXISTS "Authenticated admins can update photos" ON public.photos;
CREATE POLICY "Authenticated admins can update photos"
  ON public.photos
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Authenticated admins can delete photos
DROP POLICY IF EXISTS "Authenticated admins can delete photos" ON public.photos;
CREATE POLICY "Authenticated admins can delete photos"
  ON public.photos
  FOR DELETE
  TO authenticated
  USING (true);

-- 5. Storage bucket for uploaded school photographs
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'school-photos',
  'school-photos',
  true,
  15728640, -- 15 MB per file
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO NOTHING;

-- Public read access to uploaded images
DROP POLICY IF EXISTS "Public read school-photos" ON storage.objects;
CREATE POLICY "Public read school-photos"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'school-photos');

-- Authenticated admin upload/update/delete access
DROP POLICY IF EXISTS "Authenticated upload school-photos" ON storage.objects;
CREATE POLICY "Authenticated upload school-photos"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'school-photos');

DROP POLICY IF EXISTS "Authenticated update school-photos" ON storage.objects;
CREATE POLICY "Authenticated update school-photos"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'school-photos');

DROP POLICY IF EXISTS "Authenticated delete school-photos" ON storage.objects;
CREATE POLICY "Authenticated delete school-photos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'school-photos');
