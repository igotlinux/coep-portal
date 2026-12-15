import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { mapApplication, mapOpportunity } from "@/lib/server/models";
import { companyMap } from "@/lib/server/util";
import { requireCompleteStudent, withApi } from "@/lib/server/auth";
import { shapeOpportunity } from "@/lib/server/student-helpers";

export const GET = withApi(async (req) => {
  const { uid, student } = await requireCompleteStudent(req);
  const [{ rows: oppRows }, { rows: appRows }, cmap] = await Promise.all([
    query(`SELECT * FROM opportunities WHERE status = 'published'`),
    query(`SELECT * FROM applications WHERE student_id = $1`, [uid]),
    companyMap(),
  ]);

  const apps = Object.fromEntries(appRows.map((r) => [r.opportunity_id, mapApplication(r)]));
  const list = oppRows
    .map((r) => mapOpportunity(r))
    .map((o) => shapeOpportunity(o, cmap, student, apps[o.id]))
    .filter((o) => o.company && !o.company.archived)
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

  return NextResponse.json(list);
});
