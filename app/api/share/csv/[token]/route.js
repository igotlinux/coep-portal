import { query } from "@/lib/server/db";
import { HttpError } from "@/lib/server/util";
import { withApi } from "@/lib/server/auth";

export const GET = withApi(async (_req, { params }) => {
  const token = String(params?.token || "").trim();
  if (!/^[a-f0-9]{48}$/i.test(token)) {
    throw new HttpError(404, "CSV link not found or expired.");
  }

  const { rows } = await query(
    `SELECT filename, csv_content FROM csv_shares WHERE token = $1 AND expires_at > now()`,
    [token]
  );
  if (!rows[0]) {
    throw new HttpError(404, "CSV link not found or expired.");
  }

  const safeName = rows[0].filename.replace(/[^\w.\-]/g, "_") || "applications.csv";
  return new Response(rows[0].csv_content, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
});
