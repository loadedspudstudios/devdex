import type { AllowedImageType } from "@/core/types";

export interface SniffResult {
  mime: AllowedImageType;
  width?: number;
  height?: number;
}

/** Identify PNG, JPEG, GIF and WebP from magic bytes, and read dimensions where cheap. */
export function sniffImageType(b: Uint8Array): SniffResult | null {
  if (b.length < 12) return null;
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  // PNG: 89 50 4E 47 0D 0A 1A 0A, IHDR width/height at 16/20
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    return { mime: "image/png", ...(b.length >= 24 ? { width: dv.getUint32(16), height: dv.getUint32(20) } : {}) };
  }
  // GIF87a / GIF89a, little-endian dimensions at 6/8
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) {
    return { mime: "image/gif", width: dv.getUint16(6, true), height: dv.getUint16(8, true) };
  }
  // RIFF....WEBP
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) {
    return { mime: "image/webp" };
  }
  // JPEG: FF D8 FF, then walk segments to the SOF marker
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      const len = dv.getUint16(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { mime: "image/jpeg", height: dv.getUint16(i + 5), width: dv.getUint16(i + 7) };
      }
      i += 2 + len;
    }
    return { mime: "image/jpeg" };
  }
  return null;
}
