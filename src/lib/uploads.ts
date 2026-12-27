import "server-only";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { AppError } from "./security";
export function uploadDirectory() {
  if (
    process.env.NODE_ENV === "production" &&
    (!process.env.UPLOADS_DIR || !path.isAbsolute(process.env.UPLOADS_DIR))
  )
    throw new AppError(503, "يجب إعداد مسار مطلق لتخزين آمن ودائم للصور أولاً.");
  const directory = path.resolve(
    /*turbopackIgnore: true*/ process.env.UPLOADS_DIR ||
      path.join(process.cwd(), ".data", "uploads"),
  );
  const publicDirectory = path.resolve(process.cwd(), "public");
  if (
    directory === publicDirectory ||
    directory.startsWith(publicDirectory + path.sep)
  )
    throw new AppError(
      503,
      "لا يمكن تخزين الصور الخاصة داخل مجلد الموقع العام.",
    );
  return directory;
}
export async function savePrivateImage(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0 || file.size > 8 * 1024 * 1024)
    throw new AppError(400, "يجب اختيار صورة بحجم لا يتجاوز 8 ميغابايت.");
  const input = Buffer.from(await file.arrayBuffer());
  let output: Buffer;
  try {
    const image = sharp(input, {
      limitInputPixels: 20_000_000,
      failOn: "error",
    });
    const metadata = await image.metadata();
    if (
      !metadata.format ||
      !["jpeg", "png", "webp"].includes(metadata.format) ||
      !metadata.width ||
      !metadata.height ||
      metadata.width * metadata.height > 20_000_000
    )
      throw new Error("format");
    // Re-encoding strips EXIF/GPS and ignores a supplied file name or MIME type.
    output = await image
      .rotate()
      .resize({
        width: 2400,
        height: 2400,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    throw new AppError(
      400,
      "صيغة الصورة غير صالحة. استخدم JPG أو PNG أو WebP.",
    );
  }
  const directory = uploadDirectory();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const name = `${randomUUID()}.webp`;
  await writeFile(path.join(directory, name), output, {
    mode: 0o600,
    flag: "wx",
  });
  return name;
}
export function uploadPath(name: string) {
  if (!/^[a-f0-9-]{36}\.webp$/.test(name))
    throw new AppError(404, "الصورة غير موجودة.");
  return path.join(/*turbopackIgnore: true*/ uploadDirectory(), name);
}
