import { fitWithin } from "../../shared/admin/quick.js";

/** Shrink a phone photo before upload: long side ≤ 1600px, WebP 0.82 (JPEG fallback). Returns the original if it can't be decoded. */
export async function resizeImage(file) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const { w, h } = fitWithin(bmp.width, bmp.height);
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    canvas.getContext("2d").drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    const blob = (await new Promise((r) => canvas.toBlob(r, "image/webp", 0.82)))
      ?? (await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.82)));
    if (!blob) return file;
    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "photo"}.${ext}`, { type: blob.type });
  } catch {
    return file;
  }
}
