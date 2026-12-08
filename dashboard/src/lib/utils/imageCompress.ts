/**
 * Compresses large mobile camera/screenshot images in-browser before uploading.
 * Solves mobile upload failures (high-res 4-10MB phone photos & slow 4G uploads)
 * by resizing to max 1600px and encoding as clean JPEG (~200-400KB).
 * PDF files are returned untouched.
 */
export async function compressImageForUpload(file: File, maxDim = 1600, quality = 0.82): Promise<File> {
  if (!file) return file;
  const lowerName = file.name.toLowerCase();
  if (file.type === 'application/pdf' || lowerName.endsWith('.pdf')) {
    return file;
  }
  // Skip tiny files (< 450KB) that are already standard JPEG/PNG/WebP
  if (file.size < 450 * 1024 && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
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

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
      );
      if (!blob) return file;

      const baseName = file.name.replace(/\.[^.]+$/, '') || 'upload';
      return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
    } finally {
      URL.revokeObjectURL(imgUrl);
    }
  } catch {
    return file;
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}
