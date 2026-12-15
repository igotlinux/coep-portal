import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { requireAdmin, withApi } from "@/lib/server/auth";

export const GET = withApi(async () => {
  requireAdmin();
  const { rows } = await query(`SELECT * FROM admin_audit_logs ORDER BY at DESC LIMIT 100`);
  return NextResponse.json(rows.map((r) => ({ id: r.id, action: r.action, details: r.details, at: r.at })));
});
