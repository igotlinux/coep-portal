import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { mapApplication } from "@/lib/server/models";
import { requireStudent, withApi } from "@/lib/server/auth";

export const GET = withApi(async (req) => {
  const { uid } = await requireStudent(req);
  const { rows } = await query(
    `SELECT a.*,
            COALESCE(NULLIF(a.company_name, ''), NULLIF(o.company_name, ''), c.name, '') AS resolved_company,
            COALESCE(NULLIF(a.opportunity_type, ''), NULLIF(o.opportunity_type, ''), 'Internship') AS resolved_type,
            o.status AS opp_status
       FROM applications a
       LEFT JOIN opportunities o ON o.id = a.opportunity_id
       LEFT JOIN companies c ON c.id = COALESCE(a.company_id, o.company_id)
      WHERE a.student_id = $1 AND a.status NOT IN ('Withdrawn', 'Not Interested')
      ORDER BY a.created_at DESC`,
    [uid]
  );

  return NextResponse.json(
    rows.map((r) => {
      const a = mapApplication(r);
      return {
        id: a.id,
        opportunityId: a.opportunityId,
        opportunityDeleted: r.opp_status === "deleted" || !r.opp_status,
        opportunityType: r.resolved_type || "Internship",
        role: a.role,
        companyName: r.resolved_company || "",
        status: a.status,
        eligibility: a.eligibility,
        snapshot: {
          fullName: a.snapshot?.fullName,
          cgpa: a.snapshot?.cgpa,
          branch: a.snapshot?.branch,
          year: a.snapshot?.year,
          cvVersion: a.snapshot?.cvVersion,
        },
        history: a.history,
        createdAt: a.createdAt,
      };
    })
  );
});
