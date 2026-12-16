'use client';

/**
 * Resizes and compresses a local image File into a compact data URL (<= 320 KB)
 * so Admin can upload banners, logos, and product photos directly from desktop
 * or mobile without relying on writable serverless filesystems.
 */
export async function fileToOptimizedDataUrl(file: File, maxDim = 960): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, or WebP).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Image is too large (max 12 MB source file).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unable to decode image file.'));
    el.src = rawDataUrl;
  });

  const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported in this browser.');
  ctx.drawImage(img, 0, 0, width, height);

  const preferredMime = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
  let result = canvas.toDataURL(preferredMime, 0.82);
  if (!result.startsWith('data:image/')) {
    result = canvas.toDataURL('image/jpeg', 0.8);
  }
  if (result.length > 480_000) {
    result = canvas.toDataURL('image/jpeg', 0.65);
  }
  if (result.length > 500_000) {
    throw new Error('Compressed image still exceeds 350 KB limit. Try a smaller image or URL.');
  }
  return result;
}
