import "server-only";
import sharp from "sharp";

const AVATAR_MAX_DIMENSION_PX = 512;
const AVATAR_WEBP_QUALITY = 82;

export async function optimizeAvatarImage(file: File): Promise<{ buffer: Buffer; contentType: string }> {
  const arrayBuffer = await file.arrayBuffer();

  const buffer = await sharp(Buffer.from(arrayBuffer))
    .rotate()
    .resize(AVATAR_MAX_DIMENSION_PX, AVATAR_MAX_DIMENSION_PX, { fit: "cover" })
    .webp({ quality: AVATAR_WEBP_QUALITY })
    .toBuffer();

  return { buffer, contentType: "image/webp" };
}
