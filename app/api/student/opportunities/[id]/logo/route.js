import { query } from "@/lib/server/db";
import { fileResponse } from "@/lib/server/files";
import { HttpError } from "@/lib/server/util";
import { requireCompleteStudent, withApi } from "@/lib/server/auth";
import { loadPublishedOpportunity } from "@/lib/server/student-helpers";

export const GET = withApi(async (req, { params }) => {
  await requireCompleteStudent(req);
  const o = await loadPublishedOpportunity(params.id);
  const { rows } = await query(`SELECT name, logo FROM companies WHERE id = $1`, [o.companyId]);
  if (!rows[0]?.logo) throw new HttpError(404, "No logo uploaded");
  return fileResponse(rows[0].logo, `${rows[0].name}-logo`);
});
