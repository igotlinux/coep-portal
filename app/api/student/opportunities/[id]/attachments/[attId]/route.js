import { query } from "@/lib/server/db";
import { fileResponse } from "@/lib/server/files";
import { HttpError } from "@/lib/server/util";
import { requireCompleteStudent, withApi } from "@/lib/server/auth";
import { loadPublishedOpportunity } from "@/lib/server/student-helpers";

export const GET = withApi(async (req, { params }) => {
  await requireCompleteStudent(req);
  const o = await loadPublishedOpportunity(params.id);
  const { rows } = await query(
    `SELECT a.*, c.name AS company_name
       FROM company_attachments a JOIN companies c ON c.id = a.company_id
      WHERE a.id = $1 AND a.company_id = $2`,
    [params.attId, o.companyId]
  );
  if (!rows.length) throw new HttpError(404, "Attachment not found");
  const att = rows[0];
  return fileResponse(att, att.name || `${att.company_name}-attachment`);
});
