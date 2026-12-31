import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export class MediaError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function imageExtension(bytes: Buffer): string {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "jpg";
  if (["GIF87a", "GIF89a"].includes(bytes.subarray(0, 6).toString())) return "gif";
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP") return "webp";
  if (bytes.length >= 16 && bytes.subarray(4, 8).toString() === "ftyp" && ["avif", "avis"].includes(bytes.subarray(8, 12).toString())) return "avif";
  throw new MediaError("仅支持 JPEG、PNG、GIF、WebP 或 AVIF 图片", 415);
}

export async function storeImage(options: {
  bytes: Buffer;
  userId: string | null;
  subDir: string;
  temporaryAvatar: boolean;
  root: string;
  publicUrl: string;
}) {
  const { bytes, userId, subDir, temporaryAvatar, root, publicUrl } = options;
  if (!root || !publicUrl || !root.startsWith("/")) throw new MediaError("图片存储尚未配置", 503);
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) throw new MediaError("图片大小须在 1 字节至 10 MB 之间", 413);
  if (!["photos", "avatars"].includes(subDir)) throw new MediaError("无效的上传目录", 400);
  if (!userId && !(temporaryAvatar && subDir === "avatars")) throw new MediaError("请先登录", 401);
  if (userId && !/^[a-zA-Z0-9_-]{1,100}$/.test(userId)) throw new MediaError("无效的用户身份", 401);
  const extension = imageExtension(bytes);
  const key = `public/diaryRecord/${userId || "temp"}/${subDir}/${Date.now()}-${randomUUID()}.${extension}`;
  const destination = join(resolve(root), key);
  await mkdir(resolve(destination, ".."), { recursive: true, mode: 0o755 });
  await writeFile(destination, bytes, { flag: "wx", mode: 0o644 });
  return { key, url: `${publicUrl.replace(/\/$/, "")}/${key}` };
}
