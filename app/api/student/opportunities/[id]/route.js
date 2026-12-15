import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { mapApplication } from "@/lib/server/models";
import { HttpError } from "@/lib/server/util";
import { requireCompleteStudent, withApi } from "@/lib/server/auth";
import { loadPublishedOpportunity, mapCompanyRow, shapeOpportunity } from "@/lib/server/student-helpers";

export const GET = withApi(async (req, { params }) => {
  const { uid, student } = await requireCompleteStudent(req);
  const o = await loadPublishedOpportunity(params.id);
  const [{ rows: cRows }, { rows: aRows }] = await Promise.all([
    o.companyId ? query(`SELECT * FROM companies WHERE id = $1`, [o.companyId]) : Promise.resolve({ rows: [] }),
    query(`SELECT * FROM applications WHERE id = $1`, [`${uid}_${o.id}`]),
  ]);
  if (cRows.length && cRows[0].archived) throw new HttpError(404, "Opportunity not found");

  const cmap = cRows.length ? { [o.companyId]: { id: cRows[0].id, ...mapCompanyRow(cRows[0]) } } : {};
  return NextResponse.json(shapeOpportunity(o, cmap, student, aRows.length ? mapApplication(aRows[0]) : null));
});
