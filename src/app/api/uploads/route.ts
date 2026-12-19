import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { MAX_UPLOAD_BYTES, UPLOAD_DIR, sniffImage } from "@/lib/uploads";

export const dynamic = "force-dynamic";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 64 * 1024) return fail("That image is over 8 MB.", 413);

  let file: FormDataEntryValue | null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    return fail("Upload an image file.");
  }
  if (!(file instanceof File)) return fail("Upload an image file.");
  if (file.size > MAX_UPLOAD_BYTES) return fail("That image is over 8 MB.", 413);

  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniffImage(buf);
  if (!ext) return fail("Use a PNG, JPEG, GIF or WebP image.", 415);

  const name = `${randomUUID()}.${ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), buf);

  return Response.json({ url: `/api/uploads/${name}` });
}
