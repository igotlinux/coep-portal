import fs from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";
import { HttpError } from "./util.js";

export const STORAGE = path.resolve(process.env.STORAGE_DIR || "./storage");
const MAX_FILE_BYTES = 5 * 1024 * 1024;

// Detect real file type from magic bytes, never from file extension or client MIME header.
function sniff(b) {
  if (b.length > 5 && b.subarray(0, 5).toString("latin1") === "%PDF-") {
    return { ext: "pdf", mime: "application/pdf" };
  }
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    return { ext: "png", mime: "image/png" };
  }
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  return null;
}

export async function readUploadedFile(req) {
  let formData;
  try {
    formData = await req.formData();
  } catch {
    throw new HttpError(400, "Upload failed.");
  }
  const file = formData.get("file");
  if (!file || typeof file === "string") {
    throw new HttpError(400, "No file received.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new HttpError(400, "File is too large (max 5 MB).");
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length > MAX_FILE_BYTES) {
    throw new HttpError(400, "File is too large (max 5 MB).");
  }
  return { buffer, originalName: file.name || "" };
}

export async function saveFile(folder, kind, buffer, allowedExts, originalName = "") {
  const type = sniff(buffer);
  if (!type || !allowedExts.includes(type.ext)) {
    throw new HttpError(
      400,
      allowedExts.includes("pdf") && allowedExts.length === 1
        ? "Only PDF files are accepted."
        : "Only JPG or PNG images are accepted."
    );
  }
  const name = `${kind}-${randomBytes(8).toString("hex")}.${type.ext}`;
  await fs.mkdir(path.join(STORAGE, folder), { recursive: true });
  await fs.writeFile(path.join(STORAGE, folder, name), buffer);
  return {
    path: `${folder}/${name}`,
    mime: type.mime,
    size: buffer.length,
    name: originalName.replace(/[^\w.\- ]/g, "").slice(0, 100),
  };
}

function resolveSafe(rel) {
  const full = path.resolve(STORAGE, rel);
  if (!full.startsWith(STORAGE + path.sep)) throw new HttpError(400, "Invalid path");
  return full;
}

export async function fileResponse(meta, filename = "file") {
  const full = resolveSafe(meta.path);
  let buf;
  try {
    buf = await fs.readFile(full);
  } catch {
    throw new HttpError(404, "File not found");
  }
  const ext = meta.path.split(".").pop();
  return new Response(buf, {
    status: 200,
    headers: {
      "Content-Type": meta.mime || "application/octet-stream",
      "Content-Disposition": `inline; filename="${filename.replace(/[^\w.\-]/g, "_")}.${ext}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}

export async function copyStored(meta, folder, kind) {
  const ext = meta.path.split(".").pop();
  const name = `${kind}-${randomBytes(8).toString("hex")}.${ext}`;
  await fs.mkdir(path.join(STORAGE, folder), { recursive: true });
  await fs.copyFile(resolveSafe(meta.path), path.join(STORAGE, folder, name));
  return { ...meta, path: `${folder}/${name}` };
}

export const absPath = resolveSafe;

export async function removeStored(meta) {
  if (!meta?.path) return;
  try {
    await fs.unlink(resolveSafe(meta.path));
  } catch {
    /* already gone */
  }
}

export async function removeFolder(folder) {
  const full = path.resolve(STORAGE, folder);
  if (!full.startsWith(STORAGE + path.sep)) throw new HttpError(400, "Invalid path");
  await fs.rm(full, { recursive: true, force: true });
}
