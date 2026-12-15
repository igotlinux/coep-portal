import { query } from "@/lib/server/db";
import { audit, HttpError } from "@/lib/server/util";
import { requireAdmin, withApi } from "@/lib/server/auth";

const EXTEND_DAYS = 7;

export const PATCH = withApi(async (req, { params }) => {
  requireAdmin(req);
  const token = String(params?.token || "").trim();
  if (!/^[a-f0-9]{48}$/i.test(token)) throw new HttpError(404, "Share link not found.");

  const newExpiry = new Date(Date.now() + EXTEND_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { rows } = await query(
    `UPDATE csv_shares SET expires_at = $2 WHERE token = $1 RETURNING token, filename, expires_at`,
    [token, newExpiry]
  );
  if (!rows[0]) throw new HttpError(404, "Share link not found.");

  await audit("applications.extend_csv_share", { filename: rows[0].filename, expiresAt: newExpiry });
  return Response.json({ ok: true, expiresAt: rows[0].expires_at });
});

export const DELETE = withApi(async (req, { params }) => {
  requireAdmin(req);
  const token = String(params?.token || "").trim();
  if (!/^[a-f0-9]{48}$/i.test(token)) throw new HttpError(404, "Share link not found.");

  const { rows } = await query(
    `DELETE FROM csv_shares WHERE token = $1 RETURNING filename`,
    [token]
  );
  if (!rows[0]) throw new HttpError(404, "Share link not found.");

  await audit("applications.revoke_csv_share", { filename: rows[0].filename });
  return Response.json({ ok: true });
});
