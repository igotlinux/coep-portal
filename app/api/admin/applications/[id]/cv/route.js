import { query } from "@/lib/server/db";
import { fileResponse } from "@/lib/server/files";
import { HttpError } from "@/lib/server/util";
import { requireAdmin, withApi } from "@/lib/server/auth";

export const GET = withApi(async (req, { params }) => {
  requireAdmin();
  const { rows } = await query(`SELECT snapshot FROM applications WHERE id = $1`, [params.id]);
  const snapshot = rows[0]?.snapshot;
  if (!snapshot?.cv) throw new HttpError(404, "CV not found");
  return fileResponse(snapshot.cv, `${snapshot.mis}-cv`);
});
