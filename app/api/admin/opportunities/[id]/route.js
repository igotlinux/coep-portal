import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { oppColumns } from "@/lib/server/models";
import { audit, HttpError } from "@/lib/server/util";
import { jsonBody, requireAdmin, withApi } from "@/lib/server/auth";
import { oppFromBody } from "@/lib/server/admin-helpers";

export const PUT = withApi(async (req, { params }) => {
  requireAdmin(req);
  const body = await jsonBody(req);
  const o = oppFromBody(body);
  const { cols, vals } = oppColumns(o);
  const assignments = cols.map((c, i) => `${c} = $${i + 2}`);
  const { rowCount } = await query(
    `UPDATE opportunities
        SET ${assignments.join(", ")}, updated_at = now()
      WHERE id = $1`,
    [params.id, ...vals]
  );
  if (!rowCount) throw new HttpError(404, "Opportunity not found");
  await audit("opportunity.update", { id: params.id });
  return NextResponse.json({ ok: true });
});

export const DELETE = withApi(async (req, { params }) => {
  requireAdmin(req);
  const { rows } = await query(
    `UPDATE opportunities
        SET status = 'deleted', updated_at = now()
      WHERE id = $1 AND status <> 'deleted'
      RETURNING id, company_name, role`,
    [params.id]
  );
  if (!rows[0]) throw new HttpError(404, "Opportunity not found");
  await audit("opportunity.delete", {
    id: rows[0].id,
    companyName: rows[0].company_name,
    role: rows[0].role,
  });
  return NextResponse.json({ ok: true });
});
