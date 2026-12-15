import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { query } from "@/lib/server/db";
import { audit, HttpError, str } from "@/lib/server/util";
import { jsonBody, requireAdmin, withApi } from "@/lib/server/auth";

export const GET = withApi(async () => {
  requireAdmin();
  const { rows } = await query(`SELECT * FROM announcements ORDER BY created_at DESC`);
  return NextResponse.json(
    rows.map((r) => ({ id: r.id, title: r.title, message: r.message, createdAt: r.created_at }))
  );
});

export const POST = withApi(async (req) => {
  requireAdmin(req);
  const body = await jsonBody(req);
  const title = str(body?.title, 150);
  const message = str(body?.message, 2000);
  if (!title || !message) throw new HttpError(400, "Title and message are required.");
  const id = randomBytes(10).toString("hex");
  await query(`INSERT INTO announcements (id, title, message) VALUES ($1, $2, $3)`, [id, title, message]);
  await audit("announcement.create", { id, title });
  return NextResponse.json({ id }, { status: 201 });
});
