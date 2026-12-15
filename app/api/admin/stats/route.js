import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { BRANCHES, YEARS, OPP_STATUS, OPP_TYPES, BACKLOG_POLICIES } from "@/lib/server/config";
import { requireAdmin, withApi } from "@/lib/server/auth";

export const GET = withApi(async () => {
  requireAdmin();
  const [{ rows: students }, { rows: opps }, { rows: apps }] = await Promise.all([
    query(`SELECT branch, year, profile_complete FROM students`),
    query(`SELECT id, status, company_name FROM opportunities WHERE status <> 'deleted'`),
    query(
      `SELECT COALESCE(NULLIF(a.company_name, ''), NULLIF(o.company_name, ''), c.name, 'Unknown') AS company_name
         FROM applications a
         LEFT JOIN opportunities o ON o.id = a.opportunity_id
         LEFT JOIN companies c ON c.id = COALESCE(a.company_id, o.company_id)
        WHERE a.status NOT IN ('Withdrawn', 'Not Interested')`
    ),
  ]);

  const byBranch = Object.fromEntries(BRANCHES.map((b) => [b, 0]));
  const byYear = Object.fromEntries(YEARS.map((y) => [y, 0]));
  let incompleteProfiles = 0;
  for (const s of students) {
    if (!s.profile_complete) incompleteProfiles++;
    if (s.branch && byBranch[s.branch] !== undefined) byBranch[s.branch]++;
    if (s.year && byYear[s.year] !== undefined) byYear[s.year]++;
  }

  const oppsByStatus = Object.fromEntries(OPP_STATUS.map((st) => [st, 0]));
  const distinctCompanies = new Set();
  for (const o of opps) {
    oppsByStatus[o.status] = (oppsByStatus[o.status] || 0) + 1;
    if (o.company_name) distinctCompanies.add(o.company_name.trim());
  }

  const appsByCompany = {};
  for (const a of apps) {
    const cname = a.company_name || "Unknown";
    appsByCompany[cname] = (appsByCompany[cname] || 0) + 1;
  }

  return NextResponse.json({
    students: students.length,
    incompleteProfiles,
    companies: distinctCompanies.size,
    opportunities: opps.length,
    applications: apps.length,
    branches: BRANCHES,
    years: YEARS,
    oppTypes: OPP_TYPES,
    backlogPolicies: BACKLOG_POLICIES,
    reports: { byBranch, byYear, oppsByStatus, appsByCompany },
  });
});
