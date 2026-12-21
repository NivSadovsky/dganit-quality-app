import "server-only";
import sharp from "sharp";

const MAX_SIDE = 1600; // px — plenty for an A4 report, a fraction of a phone photo
const JPEG_QUALITY = 80;

// Shrinks an uploaded photo to a sensible storage size: applies the camera's
// rotation (EXIF) so it displays upright everywhere, caps the longest side,
// and re-encodes as a JPEG. A 3-6MB phone photo ends up around 200-400KB.
// If the bytes cannot be decoded as an image the original is kept untouched
// rather than losing the photo.
export async function compressPhoto(input: Buffer): Promise<{ data: Buffer; ext: string; original: boolean }> {
  try {
    const data = await sharp(input, { failOn: "none" })
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" }) // PNG transparency -> white, JPEG has none
      .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
      .toBuffer();
    return { data, ext: "jpg", original: false };
  } catch {
    return { data: input, ext: "", original: true };
  }
}
