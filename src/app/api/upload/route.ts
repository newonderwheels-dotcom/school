import { NextRequest, NextResponse } from "next/server";
import { uploadImageFile } from "@/lib/photos-store";
import { getAdminAuth } from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  try {
    const auth = await getAdminAuth();
    if (!auth.authenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing image file" }, { status: 400 });
    }
    const uploaded = await uploadImageFile(file);
    return NextResponse.json(uploaded, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
