"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Cloud,
  Database,
  Edit3,
  Eye,
  EyeOff,
  HardDrive,
  ImagePlus,
  Loader2,
  LogOut,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { PhotoItem, StoreStatus } from "@/types/photo";
import { PHOTO_CATEGORIES } from "@/types/photo";

const EDITABLE_CATEGORIES = PHOTO_CATEGORIES.filter((c) => c !== "All");

interface AuthState {
  authenticated: boolean;
  mode: "supabase" | "local";
  userEmail?: string | null;
}

interface AdminDashboardProps {
  initialAuth: AuthState;
  initialStatus: StoreStatus;
}

function readImageDimensions(file: File): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ w: img.naturalWidth, h: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({ w: 1280, h: 854 });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

export function AdminDashboard({
  initialAuth,
  initialStatus,
}: AdminDashboardProps) {
  const [auth, setAuth] = useState<AuthState>(initialAuth);
  const [status, setStatus] = useState<StoreStatus>(initialStatus);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  // Filters
  const [query, setQuery] = useState("");
  const [filterCat, setFilterCat] = useState("All");

  // Upload / Add modal
  const [showUpload, setShowUpload] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [uploadDims, setUploadDims] = useState({ w: 1280, h: 854 });
  const [newTitle, setNewTitle] = useState("");
  const [newSubtitle, setNewSubtitle] = useState("Reunion Moment");
  const [newDesc, setNewDesc] = useState("");
  const [newCategory, setNewCategory] = useState("Reunion");
  const [newYear, setNewYear] = useState("2026");
  const [newFeatured, setNewFeatured] = useState(false);
  const [newPublished, setNewPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  // Edit modal
  const [editing, setEditing] = useState<PhotoItem | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<PhotoItem>>({});

  // Preview modal
  const [previewPhoto, setPreviewPhoto] = useState<PhotoItem | null>(null);

  const notify = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4000);
  }, []);

  const loadAdminPhotos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/photos?all=1", { cache: "no-store" });
      if (res.status === 401) {
        setAuth((a) => ({ ...a, authenticated: false }));
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load photos");
      setPhotos(data.photos || []);
      if (data.status) setStatus(data.status);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Load error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (auth.authenticated) {
      loadAdminPhotos();
    }
  }, [auth.authenticated, loadAdminPhotos]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Sign-in failed.");
        return;
      }
      setAuth({
        authenticated: true,
        mode: data.mode,
        userEmail: data.userEmail,
      });
      setPassword("");
      notify("ok", "Signed in to Admin Panel.");
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuth((a) => ({ ...a, authenticated: false, userEmail: null }));
    setPhotos([]);
  };

  const handleFilePick = async (file: File | null) => {
    setUploadFile(file);
    if (!file) {
      setUploadPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setUploadPreview(url);
    const dims = await readImageDimensions(file);
    setUploadDims(dims);
    if (!newTitle) {
      const base = file.name
        .replace(/\.[^.]+$/, "")
        .replace(/[-_]+/g, " ")
        .trim();
      setNewTitle(base.charAt(0).toUpperCase() + base.slice(1));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !newTitle.trim()) {
      notify("err", "Please select an image and enter a title.");
      return;
    }
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("file", uploadFile);
      const upRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const upData = await upRes.json();
      if (!upRes.ok) throw new Error(upData.error || "Upload failed");

      const createRes = await fetch("/api/photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          subtitle: newSubtitle.trim() || "Reunion Moment",
          description: newDesc.trim(),
          category: newCategory,
          year: newYear.trim() || "2026",
          image_url: upData.image_url,
          storage_path: upData.storage_path,
          width: uploadDims.w,
          height: uploadDims.h,
          aspect_ratio: Number((uploadDims.w / Math.max(1, uploadDims.h)).toFixed(4)),
          is_featured: newFeatured,
          is_published: newPublished,
        }),
      });
      const createData = await createRes.json();
      if (!createRes.ok) throw new Error(createData.error || "Failed to save photo");

      setShowUpload(false);
      setUploadFile(null);
      setUploadPreview(null);
      setNewTitle("");
      setNewDesc("");
      setNewFeatured(false);
      setNewPublished(true);
      await loadAdminPhotos();
      notify(
        "ok",
        newPublished
          ? "Photo uploaded and published to live gallery!"
          : "Photo saved as draft."
      );
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Upload failed");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (
    id: string,
    patch: Partial<PhotoItem>,
    message: string
  ) => {
    try {
      const res = await fetch(`/api/photos/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setPhotos((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...data.photo } : p))
      );
      notify("ok", message);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await handleQuickPatch(
        editing.id,
        {
          title: editDraft.title,
          subtitle: editDraft.subtitle,
          description: editDraft.description,
          category: editDraft.category,
          year: editDraft.year,
          is_featured: editDraft.is_featured,
          is_published: editDraft.is_published,
        },
        "Changes saved & published!"
      );
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (photo: PhotoItem) => {
    if (!window.confirm(`Delete "${photo.title}" from the gallery?`)) return;
    try {
      const res = await fetch(`/api/photos/${encodeURIComponent(photo.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      notify("ok", "Photo deleted.");
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Delete failed");
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setPhotos(next);
    try {
      const res = await fetch("/api/photos/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: next.map((p) => p.id) }),
      });
      if (!res.ok) throw new Error("Could not save new order");
      notify("ok", "Gallery order updated.");
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Reorder failed");
      loadAdminPhotos();
    }
  };

  const handleSeedSupabase = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/photos/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Seed failed");
      await loadAdminPhotos();
      notify("ok", `Synced ${data.inserted} curated school photos to Supabase.`);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Seed failed");
    } finally {
      setSaving(false);
    }
  };

  const filteredPhotos = photos.filter((p) => {
    const matchCat = filterCat === "All" || p.category === filterCat;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  // --- LOGIN VIEW ---
  if (!auth.authenticated) {
    const needsSetup =
      !status.supabaseConfigured && !status.localAdminPasswordSet;
    return (
      <div className="min-h-screen bg-[#121113] text-[#f2eee7] flex flex-col px-6 py-8">
        <div className="flex items-center justify-between max-w-5xl mx-auto w-full">
          <Link href="/" className="pill-btn">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back To Gallery</span>
          </Link>
          <span className="font-wordmark text-sm text-[#f2eee7]">HSLC 1990</span>
        </div>

        <div className="flex-1 flex items-center justify-center py-14">
          <div className="w-full max-w-md border border-[#f2eee7]/15 bg-[#171512] p-8 sm:p-10">
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#be6854] mb-3">
              Curator Access
            </p>
            <h1 className="font-editorial text-[40px] leading-none text-[#f2eee7] mb-3">
              Admin Panel
            </h1>
            <p className="text-sm text-[#989288] mb-8">
              Upload new photographs, edit captions, select featured 3D corridor
              cards, reorder collections, and publish live updates.
            </p>

            {/* Storage Mode Diagnostic */}
            <div className="mb-6 flex items-center gap-3 border border-[#f2eee7]/12 bg-[#121113] px-4 py-3 text-xs">
              {status.supabaseConfigured ? (
                <>
                  <Cloud className="h-4 w-4 text-[#ffbe2e] shrink-0" />
                  <span className="text-[#ded8ce]">
                    Connected to <strong className="text-[#ffbe2e]">Supabase Cloud</strong>{" "}
                    (Auth, Postgres & Storage)
                  </span>
                </>
              ) : (
                <>
                  <HardDrive className="h-4 w-4 text-[#be6854] shrink-0" />
                  <span className="text-[#c6c0b6]">
                    Local Mode active — add Supabase keys in{" "}
                    <code className="text-[#ffbe2e]">.env.local</code> for cloud sync.
                  </span>
                </>
              )}
            </div>

            {needsSetup ? (
              <div className="space-y-4 border border-[#ffbe2e]/35 bg-[#ffbe2e]/8 p-4 text-xs leading-relaxed text-[#e6dfd3]">
                <p className="font-semibold uppercase tracking-[0.14em] text-[#ffbe2e]">
                  One-Step Setup Required
                </p>
                <p>
                  Copy <code className="text-white">.env.example</code> to{" "}
                  <code className="text-white">.env.local</code> and add either:
                </p>
                <ul className="list-disc pl-4 space-y-1 text-[#d4cdc0]">
                  <li>
                    <strong>Recommended:</strong>{" "}
                    <code>NEXT_PUBLIC_SUPABASE_URL</code> +{" "}
                    <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (run{" "}
                    <code>supabase/schema.sql</code> in Supabase SQL Editor).
                  </li>
                  <li>
                    <strong>Quick Local Mode:</strong>{" "}
                    <code>ADMIN_PASSWORD=your-strong-password</code>
                  </li>
                </ul>
                <p className="text-[#a39d94]">
                  Then restart the Next.js server to sign in securely.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSignIn} className="space-y-4">
                {status.supabaseConfigured && (
                  <div>
                    <label className="block text-[10px] tracking-[0.2em] uppercase text-[#a39d94] mb-1.5">
                      Admin Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@sapatgram.edu"
                      className="w-full border border-[#f2eee7]/20 bg-[#121113] px-3.5 py-2.5 text-sm text-[#f2eee7] focus:border-[#ffbe2e] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#a39d94] mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full border border-[#f2eee7]/20 bg-[#121113] px-3.5 py-2.5 text-sm text-[#f2eee7] focus:border-[#ffbe2e] focus:outline-none"
                  />
                </div>

                {authError && (
                  <p className="text-xs text-[#ff8e78] border border-[#be6854]/45 bg-[#be6854]/12 px-3 py-2">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="pill-btn pill-btn-terracotta w-full py-3 mt-2"
                >
                  {authBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span>Sign In To Admin</span>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- AUTHENTICATED DASHBOARD ---
  const featuredCount = photos.filter((p) => p.is_featured && p.is_published).length;
  const publishedCount = photos.filter((p) => p.is_published).length;

  return (
    <div className="min-h-screen bg-[#121113] text-[#f2eee7]">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[90] flex items-center gap-2.5 border px-4 py-3 text-xs tracking-[0.06em] shadow-2xl ${
            toast.type === "ok"
              ? "border-[#ffbe2e]/50 bg-[#1a1712] text-[#f2eee7]"
              : "border-[#be6854] bg-[#2a1512] text-[#ffd7ce]"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 text-[#ffbe2e]" />
          <span>{toast.text}</span>
        </div>
      )}

      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#f2eee7]/12 bg-[#121113]/92 backdrop-blur-md px-5 py-4 sm:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="pill-btn">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Live Site</span>
            </Link>
            <div>
              <p className="font-wordmark text-[15px] text-[#f2eee7]">
                HSLC 1990 ADMIN
              </p>
              <p className="text-[10px] tracking-[0.18em] uppercase text-[#8f897f] flex items-center gap-1.5">
                {status.supabaseConfigured ? (
                  <>
                    <Cloud className="h-3 w-3 text-[#ffbe2e]" /> Supabase Cloud
                  </>
                ) : (
                  <>
                    <HardDrive className="h-3 w-3 text-[#be6854]" /> Local Persistent Store
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {status.supabaseConfigured && (
              <button
                type="button"
                onClick={handleSeedSupabase}
                disabled={saving}
                className="pill-btn"
              >
                <Database className="h-3.5 w-3.5" />
                <span>Sync Seed Photos</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowUpload(true)}
              className="pill-btn pill-btn-terracotta px-5"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>Upload Photo</span>
            </button>
            <button type="button" onClick={handleSignOut} className="pill-btn">
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-5 py-10 sm:px-10">
        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          {[
            { label: "Total Photographs", val: photos.length, accent: "#f2eee7" },
            { label: "Published Live", val: publishedCount, accent: "#ffbe2e" },
            { label: "Featured in 3D Corridor", val: featuredCount, accent: "#be6854" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="border border-[#f2eee7]/12 bg-[#171512] p-6"
            >
              <p className="text-[10px] tracking-[0.2em] uppercase text-[#989288]">
                {stat.label}
              </p>
              <p
                className="mt-2 font-editorial text-[44px] leading-none tabular-nums"
                style={{ color: stat.accent }}
              >
                {stat.val}
              </p>
            </div>
          ))}
        </div>

        {/* Search & Category Filter */}
        <div className="mb-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8f897f]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, categories, captions..."
              className="w-full border border-[#f2eee7]/18 bg-[#171512] pl-10 pr-4 py-2.5 text-sm text-[#f2eee7] focus:border-[#ffbe2e] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {PHOTO_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`rounded-full border px-3.5 py-1 text-[10px] tracking-[0.16em] uppercase cursor-pointer transition-colors ${
                  filterCat === cat
                    ? "border-[#f2eee7] bg-[#f2eee7] text-[#121113] font-medium"
                    : "border-[#f2eee7]/20 text-[#a6a096] hover:border-[#f2eee7]/55"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Photo Manager Table / Cards */}
        {loading ? (
          <div className="flex items-center justify-center py-24 text-[#989288] gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-[#ffbe2e]" />
            <span className="text-xs tracking-[0.18em] uppercase">
              Loading Archive...
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPhotos.map((photo) => {
              const globalIdx = photos.findIndex((p) => p.id === photo.id);
              return (
                <div
                  key={photo.id}
                  className="flex flex-col md:flex-row md:items-center gap-4 border border-[#f2eee7]/12 bg-[#161411] p-3.5 hover:border-[#f2eee7]/30 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewPhoto(photo)}
                    className="relative h-20 w-28 shrink-0 overflow-hidden bg-[#0e0d0b] cursor-pointer"
                  >
                    <img
                      src={photo.image_url}
                      alt={photo.title}
                      className="h-full w-full object-cover"
                    />
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] tracking-[0.18em] uppercase text-[#be6854]">
                        #{String(globalIdx + 1).padStart(2, "0")} · {photo.category}
                      </span>
                      {photo.is_featured && (
                        <span className="rounded-full bg-[#ffbe2e]/18 border border-[#ffbe2e]/50 px-2 py-0.5 text-[9px] tracking-[0.16em] uppercase text-[#ffbe2e]">
                          3D Corridor
                        </span>
                      )}
                      {!photo.is_published && (
                        <span className="rounded-full bg-[#f2eee7]/10 border border-[#f2eee7]/25 px-2 py-0.5 text-[9px] tracking-[0.16em] uppercase text-[#a39d94]">
                          Draft
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 font-editorial text-[22px] leading-tight text-[#f2eee7] truncate">
                      {photo.title}
                    </h3>
                    <p className="text-xs text-[#989288] line-clamp-1">
                      {photo.description || photo.subtitle}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      title="Move earlier"
                      disabled={globalIdx <= 0}
                      onClick={() => handleMove(globalIdx, -1)}
                      className="p-2 border border-[#f2eee7]/15 text-[#c6c0b6] hover:text-white hover:border-[#f2eee7]/50 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Move later"
                      disabled={globalIdx >= photos.length - 1}
                      onClick={() => handleMove(globalIdx, 1)}
                      className="p-2 border border-[#f2eee7]/15 text-[#c6c0b6] hover:text-white hover:border-[#f2eee7]/50 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title={
                        photo.is_featured
                          ? "Remove from 3D Corridor"
                          : "Feature in 3D Corridor"
                      }
                      onClick={() =>
                        handleQuickPatch(
                          photo.id,
                          { is_featured: !photo.is_featured },
                          !photo.is_featured
                            ? "Added to 3D Corridor!"
                            : "Removed from 3D Corridor."
                        )
                      }
                      className={`p-2 border cursor-pointer transition-colors ${
                        photo.is_featured
                          ? "border-[#ffbe2e]/60 bg-[#ffbe2e]/15 text-[#ffbe2e]"
                          : "border-[#f2eee7]/15 text-[#989288] hover:text-[#ffbe2e]"
                      }`}
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title={
                        photo.is_published ? "Unpublish (Draft)" : "Publish Live"
                      }
                      onClick={() =>
                        handleQuickPatch(
                          photo.id,
                          { is_published: !photo.is_published },
                          !photo.is_published
                            ? "Published live!"
                            : "Moved to draft."
                        )
                      }
                      className={`p-2 border cursor-pointer transition-colors ${
                        photo.is_published
                          ? "border-[#f2eee7]/25 text-[#f2eee7]"
                          : "border-[#be6854]/45 text-[#be6854]"
                      }`}
                    >
                      {photo.is_published ? (
                        <Eye className="h-3.5 w-3.5" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      title="Edit details"
                      onClick={() => {
                        setEditing(photo);
                        setEditDraft({ ...photo });
                      }}
                      className="p-2 border border-[#f2eee7]/15 text-[#c6c0b6] hover:text-white hover:border-[#f2eee7]/55 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete photo"
                      onClick={() => handleDelete(photo)}
                      className="p-2 border border-[#be6854]/30 text-[#d07863] hover:bg-[#be6854] hover:text-white cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* UPLOAD MODAL */}
      {showUpload && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto border border-[#f2eee7]/20 bg-[#171512] p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-editorial text-3xl text-[#f2eee7]">
                Upload Photograph
              </h2>
              <button
                type="button"
                onClick={() => setShowUpload(false)}
                className="p-1.5 text-[#a39d94] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <label className="block border border-dashed border-[#f2eee7]/30 bg-[#121113] p-6 text-center cursor-pointer hover:border-[#ffbe2e]/70 transition-colors">
                {uploadPreview ? (
                  <img
                    src={uploadPreview}
                    alt="Upload preview"
                    className="mx-auto max-h-52 object-contain"
                  />
                ) : (
                  <div className="py-4">
                    <Upload className="mx-auto h-7 w-7 text-[#be6854] mb-2" />
                    <p className="text-xs tracking-[0.16em] uppercase text-[#ded8ce]">
                      Click to choose JPEG, PNG, WebP, or AVIF
                    </p>
                    <p className="mt-1 text-[11px] text-[#8f897f]">
                      Max 15 MB · Stored in{" "}
                      {status.supabaseConfigured ? "Supabase Storage" : "public/uploads"}
                    </p>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
                />
              </label>

              <div>
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#a39d94] mb-1">
                  Title *
                </label>
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full border border-[#f2eee7]/20 bg-[#121113] px-3 py-2 text-sm text-[#f2eee7]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] tracking-[0.18em] uppercase text-[#a39d94] mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full border border-[#f2eee7]/20 bg-[#121113] px-3 py-2 text-sm text-[#f2eee7]"
                  >
                    {EDITABLE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.18em] uppercase text-[#a39d94] mb-1">
                    Subtitle
                  </label>
                  <input
                    value={newSubtitle}
                    onChange={(e) => setNewSubtitle(e.target.value)}
                    className="w-full border border-[#f2eee7]/20 bg-[#121113] px-3 py-2 text-sm text-[#f2eee7]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.18em] uppercase text-[#a39d94] mb-1">
                    Year
                  </label>
                  <input
                    value={newYear}
                    onChange={(e) => setNewYear(e.target.value)}
                    className="w-full border border-[#f2eee7]/20 bg-[#121113] px-3 py-2 text-sm text-[#f2eee7]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#a39d94] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full border border-[#f2eee7]/20 bg-[#121113] px-3 py-2 text-sm text-[#f2eee7]"
                />
              </div>

              <div className="flex flex-wrap gap-6 pt-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newFeatured}
                    onChange={(e) => setNewFeatured(e.target.checked)}
                    className="accent-[#ffbe2e]"
                  />
                  <span>Feature in 3D Homepage Corridor</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newPublished}
                    onChange={(e) => setNewPublished(e.target.checked)}
                    className="accent-[#be6854]"
                  />
                  <span>Publish Immediately</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="pill-btn"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="pill-btn pill-btn-terracotta px-6"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span>Upload & Save</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editing && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto border border-[#f2eee7]/20 bg-[#171512] p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-editorial text-3xl text-[#f2eee7]">
                Edit Photograph
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-[#a39d94] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <img
                src={editing.image_url}
                alt={editing.title}
                className="max-h-48 w-full object-contain bg-[#0f0e0d] border border-[#f2eee7]/10"
              />
              <div>
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#a39d94] mb-1">
                  Title
                </label>
                <input
                  required
                  value={editDraft.title || ""}
                  onChange={(e) =>
                    setEditDraft((d) => ({ ...d, title: e.target.value }))
                  }
                  className="w-full border border-[#f2eee7]/20 bg-[#121113] px-3 py-2 text-sm text-[#f2eee7]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] tracking-[0.18em] uppercase text-[#a39d94] mb-1">
                    Category
                  </label>
                  <select
                    value={editDraft.category || "Reunion"}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, category: e.target.value }))
                    }
                    className="w-full border border-[#f2eee7]/20 bg-[#121113] px-3 py-2 text-sm text-[#f2eee7]"
                  >
                    {EDITABLE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.18em] uppercase text-[#a39d94] mb-1">
                    Subtitle
                  </label>
                  <input
                    value={editDraft.subtitle || ""}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, subtitle: e.target.value }))
                    }
                    className="w-full border border-[#f2eee7]/20 bg-[#121113] px-3 py-2 text-sm text-[#f2eee7]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.18em] uppercase text-[#a39d94] mb-1">
                    Year
                  </label>
                  <input
                    value={editDraft.year || ""}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, year: e.target.value }))
                    }
                    className="w-full border border-[#f2eee7]/20 bg-[#121113] px-3 py-2 text-sm text-[#f2eee7]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] tracking-[0.18em] uppercase text-[#a39d94] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editDraft.description || ""}
                  onChange={(e) =>
                    setEditDraft((d) => ({ ...d, description: e.target.value }))
                  }
                  className="w-full border border-[#f2eee7]/20 bg-[#121113] px-3 py-2 text-sm text-[#f2eee7]"
                />
              </div>
              <div className="flex flex-wrap gap-6 pt-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editDraft.is_featured)}
                    onChange={(e) =>
                      setEditDraft((d) => ({
                        ...d,
                        is_featured: e.target.checked,
                      }))
                    }
                    className="accent-[#ffbe2e]"
                  />
                  <span>Feature in 3D Corridor</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editDraft.is_published)}
                    onChange={(e) =>
                      setEditDraft((d) => ({
                        ...d,
                        is_published: e.target.checked,
                      }))
                    }
                    className="accent-[#be6854]"
                  />
                  <span>Published Live</span>
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="pill-btn"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="pill-btn pill-btn-terracotta px-6"
                >
                  Save & Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LIVE CARD PREVIEW MODAL */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/85 p-6"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="max-w-lg w-full border border-[#f2eee7]/20 bg-[#161411] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewPhoto.image_url}
              alt={previewPhoto.title}
              className="w-full max-h-[60vh] object-contain bg-[#0e0d0b]"
            />
            <div className="monolith-amber-trim" />
            <div className="p-6">
              <p className="text-[10px] tracking-[0.22em] uppercase text-[#be6854]">
                {previewPhoto.category} · {previewPhoto.subtitle}
              </p>
              <h3 className="mt-1 font-editorial text-3xl text-[#f2eee7]">
                {previewPhoto.title}
              </h3>
              <p className="mt-2 text-sm text-[#a39d94]">
                {previewPhoto.description}
              </p>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="pill-btn mt-5"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
