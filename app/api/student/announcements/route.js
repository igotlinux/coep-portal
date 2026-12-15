import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { requireCompleteStudent, withApi } from "@/lib/server/auth";

export const GET = withApi(async (req) => {
  await requireCompleteStudent(req);
  const { rows } = await query(
    `SELECT id, title, message, created_at FROM announcements ORDER BY created_at DESC LIMIT 10`
  );
  return NextResponse.json(
    rows.map((r) => ({ id: r.id, title: r.title, message: r.message, createdAt: r.created_at }))
  );
});
