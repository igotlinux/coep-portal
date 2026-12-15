import { audit, toCsv } from "@/lib/server/util";
import { requireAdmin, withApi } from "@/lib/server/auth";
import { filteredStudents } from "@/lib/server/admin-helpers";

export const GET = withApi(async (req) => {
  requireAdmin();
  const rows = await filteredStudents(req.nextUrl.searchParams);
  await audit("students.export", { count: rows.length });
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
      "Backlogs",
      "Profile complete",
      "Account disabled",
    ],
    ...rows.map((s) => [
      s.mis,
      s.firstName,
      s.fatherName,
      s.surname,
      s.fullName,
      s.email,
      s.branch,
      s.year,
      s.cgpa,
      s.activeBacklogs,
      s.profileComplete ? "Yes" : "No",
      s.disabled ? "Yes" : "No",
    ]),
  ]);
  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="students.csv"',
    },
  });
});
