import { query } from "@/lib/server/db";
import { fileResponse } from "@/lib/server/files";
import { HttpError } from "@/lib/server/util";
import { requireAdmin, withApi } from "@/lib/server/auth";

export const GET = withApi(async (req, { params }) => {
  requireAdmin();
  const { rows } = await query(
    `SELECT f.*, s.mis FROM student_files f JOIN students s ON s.id = f.student_id
      WHERE f.student_id = $1 AND f.kind = $2`,
    [params.id, params.kind]
  );
  if (!rows.length) throw new HttpError(404, "File not found");
  return fileResponse(rows[0], `${rows[0].mis}-${params.kind}`);
});
