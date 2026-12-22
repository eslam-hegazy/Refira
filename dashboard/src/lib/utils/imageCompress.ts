/**
 * High-efficiency client-side image compressor before upload:
 * - Resizes mobile/camera photos to max 960px (crisp on all web/mobile screens)
 * - Encodes as WebP (with JPEG fallback) using adaptive quality (0.62 -> 0.48 if > 55KB)
 * - Shrinks typical 3–6MB photos to ~20–50KB (~98% smaller) so DB storage holds 10,000+ images
 * - Leaves PDFs and already-tiny (< 35KB) WebP/JPEG files untouched
 */
export async function compressImageForUpload(file: File, maxDim = 960, quality = 0.62): Promise<File> {
  if (!file) return file;
  const lowerName = file.name.toLowerCase();
  if (file.type === 'application/pdf' || lowerName.endsWith('.pdf')) {
    return file;
  }
  if (file.size < 35 * 1024 && ['image/webp', 'image/jpeg'].includes(file.type)) {
    return file;
  }

  try {
    const imgUrl = URL.createObjectURL(file);
    try {
      const img = await loadImage(imgUrl);
      let { naturalWidth: w, naturalHeight: h } = img;
      if (!w || !h) return file;

      if (w > maxDim || h > maxDim) {
        const scale = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * scale);
        h = Math.round(h * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      // Prefer WebP (35–55% smaller than JPEG) with automatic JPEG fallback
      let ext = 'webp';
      let mime = 'image/webp';
      let blob = await canvasToBlob(canvas, 'image/webp', quality);
      if (!blob || blob.type !== 'image/webp') {
        ext = 'jpg';
        mime = 'image/jpeg';
        blob = await canvasToBlob(canvas, 'image/jpeg', quality);
      }

      // Second pass at slightly stronger compression if still above 55KB
      if (blob && blob.size > 55 * 1024) {
        const tighter = await canvasToBlob(canvas, mime, Math.max(0.45, quality - 0.14));
        if (tighter && tighter.size < blob.size) {
          blob = tighter;
        }
      }

      if (!blob) return file;
      if (blob.size >= file.size && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        return file;
      }

      const baseName = file.name.replace(/\.[^.]+$/, '') || 'upload';
      return new File([blob], `${baseName}.${ext}`, { type: mime });
    } finally {
      URL.revokeObjectURL(imgUrl);
    }
  } catch {
    return file;
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, quality));
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}
