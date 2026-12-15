import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { audit } from "@/lib/server/util";
import { requireAdmin, withApi } from "@/lib/server/auth";

export const DELETE = withApi(async (req, { params }) => {
  requireAdmin(req);
  await query(`DELETE FROM announcements WHERE id = $1`, [params.id]);
  await audit("announcement.delete", { id: params.id });
  return NextResponse.json({ ok: true });
});
