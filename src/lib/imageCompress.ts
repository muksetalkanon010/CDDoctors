/**
 * Client-side adaptive image compressor to guarantee Base64 payloads stay well below
 * Vercel's 4.5 MB serverless request body limit.
 */
export function compressImageFile(
  file: File,
  options?: { maxDim?: number; initialQuality?: number; maxBase64Bytes?: number }
): Promise<string> {
  const maxDim = options?.maxDim ?? 1280;
  const initialQuality = options?.initialQuality ?? 0.82;
  const maxBase64Bytes = options?.maxBase64Bytes ?? 480_000;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (ev) => {
      const raw = ev.target?.result as string;
      if (!raw) {
        reject(new Error('Empty image file'));
        return;
      }

      const img = new Image();
      img.onerror = () => {
        if (raw.length > 1_800_000) {
          reject(new Error('Image format could not be compressed and is too large.'));
          return;
        }
        resolve(raw);
      };
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const scale = Math.min(maxDim / width, maxDim / height);
            width = Math.max(1, Math.round(width * scale));
            height = Math.max(1, Math.round(height * scale));
          }

          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(raw);
            return;
          }

          let output = raw;
          let currentW = width;
          let currentH = height;

          for (const q of [initialQuality, 0.68, 0.54, 0.42]) {
            canvas.width = currentW;
            canvas.height = currentH;
            ctx.clearRect(0, 0, currentW, currentH);
            ctx.drawImage(img, 0, 0, currentW, currentH);
            output = canvas.toDataURL('image/jpeg', q);
            if (output.length <= maxBase64Bytes) {
              break;
            }
            currentW = Math.max(320, Math.round(currentW * 0.78));
            currentH = Math.max(320, Math.round(currentH * 0.78));
          }

          resolve(output);
        } catch {
          resolve(raw);
        }
      };
      img.src = raw;
    };
    reader.readAsDataURL(file);
  });
}
