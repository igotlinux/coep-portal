import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { HttpError, now } from "@/lib/server/util";
import { requireCompleteStudent, withApi } from "@/lib/server/auth";
import { loadPublishedOpportunity } from "@/lib/server/student-helpers";

export const POST = withApi(async (req, { params }) => {
  const { uid } = await requireCompleteStudent(req);
  const o = await loadPublishedOpportunity(params.id);

  let companyName = o.companyName || "";
  if (o.companyId && !companyName) {
    const { rows: cRows } = await query(`SELECT name FROM companies WHERE id = $1`, [o.companyId]);
    if (cRows[0]?.name) companyName = cRows[0].name;
  }

  const appId = `${uid}_${o.id}`;
  const { rows: existing } = await query(`SELECT status FROM applications WHERE id = $1`, [appId]);
  if (existing.length && existing[0].status === "Applied") {
    throw new HttpError(409, "You have already marked yourself as interested in this role.");
  }

  const t = now();
  const history = [{ status: "Not Interested", at: t, by: "student" }];

  await query(
    `INSERT INTO applications
       (id, student_id, opportunity_id, company_id, company_name, opportunity_type, role, status, eligibility, snapshot, history, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'Not Interested', NULL, '{}'::jsonb, $8::jsonb, $9, $9)
     ON CONFLICT (id) DO UPDATE
       SET status = 'Not Interested',
           history = EXCLUDED.history,
           updated_at = EXCLUDED.updated_at`,
    [
      appId,
      uid,
      o.id,
      o.companyId || null,
      companyName,
      o.opportunityType || "Internship",
      o.role,
      JSON.stringify(history),
      t,
    ]
  );

  return NextResponse.json({ ok: true, status: "Not Interested" });
});
