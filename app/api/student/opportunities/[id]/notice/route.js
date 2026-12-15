import { query } from "@/lib/server/db";
import { fileResponse } from "@/lib/server/files";
import { HttpError } from "@/lib/server/util";
import { requireCompleteStudent, withApi } from "@/lib/server/auth";

export const GET = withApi(async (req, { params }) => {
  await requireCompleteStudent(req);
  const { rows } = await query(
    `SELECT o.notice AS opp_notice, o.company_name, c.notice AS comp_notice, c.name AS comp_name
       FROM opportunities o
       LEFT JOIN companies c ON c.id = o.company_id
      WHERE o.id = $1 AND o.status = 'published'`,
    [params.id]
  );
  if (!rows.length) throw new HttpError(404, "Opportunity not found");
  const meta = rows[0].opp_notice || rows[0].comp_notice;
  if (!meta) throw new HttpError(404, "No notice attached");
  const label = rows[0].company_name || rows[0].comp_name || "company";
  return fileResponse(meta, `${label}-notice`);
});
