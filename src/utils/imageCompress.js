// Downscales + re-encodes an image file in the browser before it's uploaded,
// so a multi-MB phone photo doesn't get sent as-is (slow on mobile data, and
// can exceed the server's upload size limit with no useful error). Mirrors
// the backend's own resize ceiling (ImageUpload::resizeToWebp, 1600px) so the
// upload is already the right size by the time it leaves the browser.
const MAX_DIMENSION = 1600;
const QUALITY = 0.82;

async function decodeToBitmap(file) {
  if (typeof createImageBitmap === "function") {
    try { return await createImageBitmap(file); } catch { /* fall through */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error("Could not read this image"));
      img.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function canEncodeWebp() {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  return c.toDataURL("image/webp").startsWith("data:image/webp");
}

// Returns a compressed File, or the original file unchanged if it isn't an
// image, is an animated GIF (canvas would flatten it to one frame), fails to
// decode, or the "compressed" result would actually be bigger.
export async function compressImage(file, { maxDimension = MAX_DIMENSION, quality = QUALITY } = {}) {
  if (!file || !file.type?.startsWith("image/") || file.type === "image/gif") return file;

  let source;
  try {
    source = await decodeToBitmap(file);
  } catch {
    return file;
  }

  const width = source.width ?? source.naturalWidth;
  const height = source.height ?? source.naturalHeight;
  if (!width || !height) return file;

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const outWidth = Math.max(1, Math.round(width * scale));
  const outHeight = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(source, 0, 0, outWidth, outHeight);
  if (source.close) source.close();

  const outType = canEncodeWebp() ? "image/webp" : "image/jpeg";
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, outType, quality));
  if (!blob || blob.size >= file.size) return file;

  const ext = outType === "image/webp" ? "webp" : "jpg";
  const name = file.name.replace(/\.[^.]+$/, "") + "." + ext;
  return new File([blob], name, { type: outType, lastModified: Date.now() });
}
