import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { hashToken } from "@/lib/server/session";
import { audit, HttpError } from "@/lib/server/util";
import { withApi, jsonBody } from "@/lib/server/auth";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";

export const POST = withApi(async (req) => {
  checkRateLimit(`mail:${getClientIp(req)}`, { max: 60, message: "Too many emails requested. Try again later." });
  const body = await jsonBody(req);
  const token = String(body?.token ?? "").trim();
  if (!token) throw new HttpError(400, "This verification link is incomplete.");

  const { rows } = await query(
    `SELECT id, email, verify_token_expires FROM students WHERE verify_token_hash = $1`,
    [hashToken(token)]
  );
  const row = rows[0];
  if (!row) throw new HttpError(400, "This verification link is invalid or has already been used.");

  if (row.verify_token_expires && new Date(row.verify_token_expires) < new Date()) {
    throw new HttpError(400, "This verification link has expired. Request a new one.");
  }

  await query(
    `UPDATE students
        SET email_verified = TRUE, verified_at = now(),
            verify_token_hash = NULL, verify_token_expires = NULL
      WHERE id = $1`,
    [row.id]
  );
  await audit("student.verify_email", { uid: row.id });

  return NextResponse.json({ ok: true, email: row.email });
});
