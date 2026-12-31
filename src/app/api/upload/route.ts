import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { MAX_IMAGE_BYTES, MediaError, storeImage } from "@/lib/media-storage";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const length = Number(request.headers.get("content-length") || 0);
    if (length > MAX_IMAGE_BYTES + 1024 * 1024) {
      return NextResponse.json({ error: "图片不能超过 10 MB" }, { status: 413 });
    }
    const user = await getCurrentUser(request);
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!file.size || file.size > MAX_IMAGE_BYTES) throw new MediaError("图片不能超过 10 MB", 413);
    const subDir = String(formData.get("subDir") || "photos");
    const temporaryAvatar = formData.get("purpose") === "temporary-avatar";
    // Ownership and filename come from the server, never the supplied key/userId.
    const result = await storeImage({
      bytes: Buffer.from(await file.arrayBuffer()),
      userId: user?.userId || null,
      subDir,
      temporaryAvatar,
      root: process.env.MEDIA_ROOT || "",
      publicUrl: process.env.MEDIA_PUBLIC_URL || "",
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof MediaError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
