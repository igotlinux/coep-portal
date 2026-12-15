import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { query } from "@/lib/server/db";
import { mapOpportunity, oppColumns } from "@/lib/server/models";
import { audit } from "@/lib/server/util";
import { jsonBody, requireAdmin, withApi } from "@/lib/server/auth";
import { oppFromBody } from "@/lib/server/admin-helpers";

export const GET = withApi(async () => {
  requireAdmin();
  const { rows } = await query(
    `SELECT o.*, COALESCE(NULLIF(o.company_name, ''), c.name, '') AS resolved_company,
            (o.notice IS NOT NULL OR c.notice IS NOT NULL) AS resolved_has_notice
       FROM opportunities o
       LEFT JOIN companies c ON c.id = o.company_id
      WHERE o.status <> 'deleted'
      ORDER BY o.created_at DESC`
  );
  return NextResponse.json(
    rows.map((r) => ({
      ...mapOpportunity(r),
      companyName: r.resolved_company || "",
      hasNotice: !!r.resolved_has_notice,
    }))
  );
});

export const POST = withApi(async (req) => {
  requireAdmin(req);
  const body = await jsonBody(req);
  const o = oppFromBody(body);
  const { cols, vals } = oppColumns(o);
  const id = randomBytes(10).toString("hex");
  const placeholders = cols.map((_, i) => `$${i + 2}`);
  await query(
    `INSERT INTO opportunities (id, ${cols.join(", ")})
     VALUES ($1, ${placeholders.join(", ")})`,
    [id, ...vals]
  );
  await audit("opportunity.create", { id, companyName: o.companyName, role: o.role, type: o.opportunityType });
  return NextResponse.json({ id }, { status: 201 });
});
