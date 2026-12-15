import { randomBytes } from "crypto";
import { query } from "@/lib/server/db";
import { audit, getPublicOrigin, HttpError, toCsv } from "@/lib/server/util";
import { requireAdmin, withApi } from "@/lib/server/auth";
import { loadApplications } from "@/lib/server/admin-helpers";

const SHARE_TTL_DAYS = 7;

export const GET = withApi(async (req) => {
  requireAdmin();
  const origin = getPublicOrigin(req);
  const { rows } = await query(
    `SELECT token, filename, opportunity_id, row_count, created_at, expires_at
       FROM csv_shares
      ORDER BY created_at DESC
      LIMIT 50`
  );
  const nowMs = Date.now();
  return Response.json(
    rows.map((r) => ({
      token: r.token,
      filename: r.filename,
      opportunityId: r.opportunity_id,
      rowCount: r.row_count,
      createdAt: r.created_at,
      expiresAt: r.expires_at,
      expired: new Date(r.expires_at).getTime() <= nowMs,
      url: `${origin}/api/share/csv/${r.token}`,
    }))
  );
});

export const POST = withApi(async (req) => {
  requireAdmin(req);
  const body = await req.json().catch(() => ({}));
  const params = new URLSearchParams();
  for (const k of ["opportunityId", "branch", "year", "eligibility"]) {
    if (body?.[k]) params.set(k, String(body[k]));
  }

  const origin = getPublicOrigin(req);
  const rows = await loadApplications(params);
  if (rows.length === 0) {
    throw new HttpError(400, "No applications match the selected filter.");
  }

  for (const a of rows) {
    if (!a.cvToken && a._cv) {
      a.cvToken = randomBytes(24).toString("hex");
      await query(`UPDATE applications SET cv_token = $2 WHERE id = $1`, [a.id, a.cvToken]);
    }
  }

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

  const first = rows[0];
  const slug = body?.opportunityId
    ? `${first.companyName}_${first.role}`.replace(/[^\w-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60)
    : "applications";
  const filename = `${slug || "applications"}_applications.csv`;

  const token = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + SHARE_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();

  // Opportunistically clean up expired shares
  await query(`DELETE FROM csv_shares WHERE expires_at < now()`).catch(() => {});

  await query(
    `INSERT INTO csv_shares (token, filename, csv_content, opportunity_id, row_count, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [token, filename, csv, body?.opportunityId || null, rows.length, expiresAt]
  );

  await audit("applications.share_csv", {
    opportunityId: body?.opportunityId || null,
    count: rows.length,
    filename,
  });

  return Response.json({
    url: `${origin}/api/share/csv/${token}`,
    filename,
    count: rows.length,
    expiresAt,
  });
});
