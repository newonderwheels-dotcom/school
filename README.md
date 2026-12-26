# HSLC 1990 — Sapatgram College Interactive 3D Alumni Gallery

An interactive 3D subterranean colonnade gallery built with **Next.js 15**, **React 19**, **Three.js / React Three Fiber**, **Drei**, **GSAP ScrollTrigger**, **Framer Motion**, **Tailwind CSS**, and **Supabase** (Database, Storage & Authentication) — faithfully recreated from the reference video and populated with all **36 unique original photographs** from the `School` folder (originals left completely untouched).

## What Was Built

1. **Opening Intro Loader** — Dark `#131214` screen with wide tracked geometric `HSLC 1990` wordmark, numbered menu preview (`1 HOME` pill), and terracotta progress counter (`0% → 100% / READY TO USE`).
2. **Exact 3D Subterranean Colonnade Corridor (`/`)** — Flanking fluted classical limestone columns, glowing warm amber ceiling light fixtures & longitudinal rails, deep atmospheric depth fog, real-time reflective obsidian floor (`MeshReflectorMaterial`), and alternating left/right framed monolith cards showcasing the curated featured school photographs.
   - Smooth scroll-driven camera fly-through powered by **GSAP ScrollTrigger**.
   - Subtle mouse-parallax sway, floating card breathing motion, hover elevation, and smooth click-to-zoom camera transition into the editorial story modal.
3. **Extended Photo Archive (Below the 3D Corridor)** — Seamless dark architectural gallery wall preserving the identical card style, warm amber pedestal trims, 3D mouse-tilt hover perspective, category pill filters (`All`, `Reunion`, `Heritage`, `Cultural`, `Ceremony`, `Awards`, `Fellowship`), and GSAP ScrollTrigger entrance reveals. Every additional photo uploaded via `/admin` appears here automatically (or in the 3D corridor when starred as Featured).
4. **Editorial Story Detail Modal** — Full-screen dark editorial case-study view with `← BACK` pill, sticky top scroll progress hairline, framed hero image, centered `Cormorant Garamond` uppercase serif headline, terracotta section labels, related collection collage, and full-bleed `NEXT STORY` card at the bottom.
5. **Working Admin Panel (`/admin`)** — Protected upload, edit, delete, reorder (Up/Down), feature-in-3D toggle, publish/draft toggle, live card preview, search/filter, and one-click Supabase seed sync.

## Original Media Integrity

- All original files in `D:\Code\school\` (`WhatsApp Image *.jpeg`, `WhatsApp Video *.mp4`, and `ref\`) remain **100% untouched**.
- Optimized WebP copies of the 36 unique photographs (2 exact duplicate JPEGs skipped) live in `public/school-photos/` with metadata in `src/data/seedPhotos.json`.

## Running Locally

```bash
npm install
npm run dev
```

Visit:
- Gallery: `http://localhost:3000/`
- Admin Panel: `http://localhost:3000/admin`

## Connecting Supabase (Database, Storage & Auth)

1. Copy `.env.example` to `.env.local`.
2. In your Supabase project, open **SQL Editor** and run `supabase/schema.sql` (creates the `photos` table, indexes, RLS policies, and public `school-photos` storage bucket).
3. Add your credentials to `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
   # Optional server-only key (never expose with NEXT_PUBLIC_)
   SUPABASE_SERVICE_ROLE_KEY=
   ```
4. Create an admin user in **Supabase Dashboard → Authentication → Users**.
5. Sign in at `/admin` and click **Sync Seed Photos** to populate the database with all 36 curated photographs.

### Quick Local Admin Mode (Without Supabase)

If you want to test `/admin` locally before connecting Supabase, set a strong password in `.env.local`:

```env
ADMIN_PASSWORD=your-strong-password
```

Restart the server and sign in at `/admin`. Uploads persist to `public/uploads/` and metadata persists to `src/data/photos.runtime.json`.

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run start` — Start production server
