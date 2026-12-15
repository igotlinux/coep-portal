import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { query } from "@/lib/server/db";
import { checkEligibility } from "@/lib/server/eligibility";
import { copyStored } from "@/lib/server/files";
import { HttpError, now } from "@/lib/server/util";
import { requireCompleteStudent, withApi } from "@/lib/server/auth";
import { loadPublishedOpportunity } from "@/lib/server/student-helpers";

export const POST = withApi(async (req, { params }) => {
  const { uid, student } = await requireCompleteStudent(req);
  const o = await loadPublishedOpportunity(params.id);

  let companyName = o.companyName || "";
  if (o.companyId) {
    const { rows: cRows } = await query(`SELECT name, archived FROM companies WHERE id = $1`, [o.companyId]);
    if (cRows.length && cRows[0].archived) throw new HttpError(404, "Opportunity is no longer active.");
    if (!companyName && cRows[0]?.name) companyName = cRows[0].name;
  }

  if (o.deadline && new Date(`${o.deadline}T23:59:59+05:30`) < new Date()) {
    throw new HttpError(400, "The application deadline has passed.");
  }

  const eligibility = checkEligibility(student, o.criteria);
  if (o.policy === "strict" && eligibility.label === "mismatch") {
    throw new HttpError(403, "You do not meet the eligibility criteria for this role.");
  }

  const appId = `${uid}_${o.id}`;
  const { rows: existing } = await query(`SELECT status FROM applications WHERE id = $1`, [appId]);
  if (existing.length && !["Withdrawn", "Not Interested"].includes(existing[0].status)) {
    throw new HttpError(409, "You have already marked yourself as interested in this role.");
  }

  const cv = await copyStored(student.files.cv, `applications/${appId}`, "cv");
  const cvToken = randomBytes(24).toString("hex");
  const t = now();
  const snapshot = {
    mis: student.mis,
    email: student.email,
    firstName: student.firstName,
    fatherName: student.fatherName,
    surname: student.surname,
    fullName: student.fullName,
    year: student.year,
    branch: student.branch,
    cgpa: student.cgpa,
    activeBacklogs: student.activeBacklogs ?? 0,
    cvVersion: student.cvVersion || 1,
    cv,
  };
  const history = [{ status: "Applied", at: t, by: "student" }];

  await query(
    `INSERT INTO applications
       (id, student_id, opportunity_id, company_id, company_name, opportunity_type, role, cv_token, status, eligibility, snapshot, history, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Applied', $9::jsonb, $10::jsonb, $11::jsonb, $12, $12)
     ON CONFLICT (id) DO UPDATE
       SET company_name = EXCLUDED.company_name,
           opportunity_type = EXCLUDED.opportunity_type,
           cv_token = EXCLUDED.cv_token,
           status = 'Applied',
           eligibility = EXCLUDED.eligibility,
           snapshot = EXCLUDED.snapshot,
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
      cvToken,
      JSON.stringify(eligibility),
      JSON.stringify(snapshot),
      JSON.stringify(history),
      t,
    ]
  );

  return NextResponse.json({ ok: true, status: "Applied", eligibility }, { status: 201 });
});
