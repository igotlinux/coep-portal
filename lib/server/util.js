import { query } from "./db.js";
import { removeFolder } from "./files.js";
import { mapCompany } from "./models.js";

export class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const now = () => new Date().toISOString();
export const str = (v, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const pickEnum = (v, list, def) => (list.includes(v) ? v : def);

export function getPublicOrigin(req) {
  const configured = (process.env.CLIENT_ORIGIN || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  const host = req?.headers?.get("x-forwarded-host") || req?.headers?.get("host") || "localhost:3000";
  const proto = req?.headers?.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").trim().replace(/\/+$/, "");
  return `${proto}://${host}${basePath}`;
}

export async function audit(action, details = {}) {
  try {
    await query(`INSERT INTO admin_audit_logs (action, details) VALUES ($1, $2::jsonb)`, [
      action,
      JSON.stringify(details),
    ]);
  } catch (e) {
    console.error("audit failed", e.message);
  }
}

const csvCell = (v) => {
  let s = String(v ?? "");
  if (/^\s*[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralize spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

export const toCsv = (rows) => rows.map((r) => r.map(csvCell).join(",")).join("\r\n");

export async function companyMap() {
  const [{ rows }, { rows: attachmentRows }] = await Promise.all([
    query(`SELECT * FROM companies`),
    query(`SELECT * FROM company_attachments ORDER BY added_at`),
  ]);

  const byCompany = {};
  for (const a of attachmentRows) {
    (byCompany[a.company_id] ||= []).push({
      id: a.id,
      path: a.path,
      mime: a.mime,
      size: a.size,
      name: a.name,
      addedAt: a.added_at,
    });
  }

  return Object.fromEntries(rows.map((r) => [r.id, mapCompany(r, byCompany[r.id] || [])]));
}

export function publicCompany(c) {
  if (!c) return null;
  const { notice, logo, attachments, ...rest } = c;
  return {
    ...rest,
    hasNotice: !!notice,
    hasLogo: !!logo,
    attachments: Array.isArray(attachments)
      ? attachments.map((a) => ({ id: a.id, name: a.name, size: a.size }))
      : [],
  };
}

// Removes the student row (files/applications cascade) plus their folders on disk.
export async function deleteStudentRecord(uid) {
  const { rows } = await query(`SELECT * FROM students WHERE id = $1`, [uid]);
  if (!rows.length) throw new HttpError(404, "Student not found");
  const student = rows[0];

  const { rows: apps } = await query(`SELECT id FROM applications WHERE student_id = $1`, [uid]);
  for (const a of apps) {
    await removeFolder(`applications/${a.id}`).catch(() => {});
  }

  await removeFolder(`students/${uid}`).catch(() => {});
  await query(`DELETE FROM students WHERE id = $1`, [uid]);

  return { student };
}
