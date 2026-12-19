import path from "node:path";

/** Where uploaded images live on disk. Mount a volume here in production. */
export const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(process.cwd(), "uploads");

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
};

/**
 * Identify the image from its first bytes instead of trusting the filename or
 * the browser-supplied type. SVG is deliberately not accepted: it can carry scripts.
 */
export function sniffImage(buf: Buffer): keyof typeof MIME_BY_EXT | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf.toString("ascii", 1, 4) === "PNG") return "png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.toString("ascii", 0, 4) === "GIF8") return "gif";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export const STORED_NAME = /^[a-f0-9-]{36}\.(png|jpg|gif|webp)$/;
