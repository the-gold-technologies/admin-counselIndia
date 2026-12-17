import { NextResponse } from "next/server";
import { cloudinary, deleteCloudinaryFileByUrl } from "@/lib/cloudinary";
import { isManagedMediaUrl } from "@/lib/mediaUrl";
import { isLocalStorageEnabled, saveUploadedFile } from "@/lib/mediaStorage";

export async function POST(request: Request) {
  try {
    const data = await request.formData();
    const file: File | null = data.get("file") as unknown as File;
    const folder = (data.get("folder") as string) || "counselindia/uploads";
    const oldUrl = data.get("oldUrl") as string | null;

    if (!file) {
      return NextResponse.json({ success: false, error: "No file uploaded" }, { status: 400 });
    }

    let url: string;
    let publicId: string;

    if (isLocalStorageEnabled()) {
      // Production: store on our own media server (prod-s3.counselindia.com)
      const saved = await saveUploadedFile(file, folder);
      url = saved.url;
      publicId = saved.publicId;
    } else {
      // Local development fallback: Cloudinary
      const buffer = Buffer.from(await file.arrayBuffer());
      const result = await new Promise<any>((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          { folder, resource_type: "auto" },
          (error, result) => (error ? reject(error) : resolve(result))
        );
        uploadStream.end(buffer);
      });
      url = result.secure_url;
      publicId = result.public_id;
    }

    // Only remove the file being replaced once the new one is safely stored, so a failed
    // upload never leaves the form pointing at a deleted file.
    if (isManagedMediaUrl(oldUrl)) {
      try {
        await deleteCloudinaryFileByUrl(oldUrl);
      } catch (err) {
        console.warn(`[Upload API] Could not delete replaced file: ${oldUrl}`, err);
      }
    }

    return NextResponse.json({
      success: true,
      url,
      publicId,
      name: file.name,
      size: file.size,
    });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Upload failed" },
      { status: /too large|not allowed|does not match/i.test(error?.message || "") ? 400 : 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    let url: string | null = null;

    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await request.json().catch(() => ({}));
      url = body.url || null;
    } else {
      const { searchParams } = new URL(request.url);
      url = searchParams.get("url");
    }

    if (!url) {
      return NextResponse.json({ success: false, error: "File URL is required" }, { status: 400 });
    }

    const deleted = await deleteCloudinaryFileByUrl(url);

    return NextResponse.json({
      success: deleted,
      url,
    });
  } catch (error: any) {
    console.error("Delete error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Delete failed" },
      { status: 500 }
    );
  }
}
