import { randomBytes } from "crypto";
import { query } from "@/lib/server/db";
import { audit, getPublicOrigin, toCsv } from "@/lib/server/util";
import { requireAdmin, withApi } from "@/lib/server/auth";
import { loadApplications } from "@/lib/server/admin-helpers";

export const GET = withApi(async (req) => {
  requireAdmin();
  const origin = getPublicOrigin(req);
  const rows = await loadApplications(req.nextUrl.searchParams);

  // Ensure every row (including any legacy applications) has a unique shareable CV token
  for (const a of rows) {
    if (!a.cvToken && a._cv) {
      a.cvToken = randomBytes(24).toString("hex");
      await query(`UPDATE applications SET cv_token = $2 WHERE id = $1`, [a.id, a.cvToken]);
    }
  }

  await audit("applications.export", { count: rows.length });
  const csv = toCsv([
    [
      "MIS",
      "Name",
      "Father's Name",
      "Surname",
      "Full Name",
      "Email",
      "Branch",
      "Year",
      "CGPA",
      "Active Backlogs",
      "Type",
      "Company",
      "Role",
      "CV Link",
      "Applied On",
    ],
    ...rows.map((a) => [
      a.student.mis,
      a.student.firstName || "",
      a.student.fatherName || "",
      a.student.surname || "",
      a.student.fullName,
      a.student.email,
      a.student.branch,
      a.student.year,
      a.student.cgpa,
      a.student.activeBacklogs ?? 0,
      a.opportunityType || "Internship",
      a.companyName,
      a.role,
      a.cvToken ? `${origin}/api/cv/${a.cvToken}` : "",
      a.createdAt,
    ]),
  ]);

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="applications.csv"',
    },
  });
});
