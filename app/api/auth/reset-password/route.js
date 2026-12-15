import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "@/lib/server/db";
import { hashToken } from "@/lib/server/session";
import { audit, HttpError } from "@/lib/server/util";
import { withApi, jsonBody } from "@/lib/server/auth";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { assertPassword } from "@/lib/server/auth-helpers";

export const POST = withApi(async (req) => {
  checkRateLimit(`mail:${getClientIp(req)}`, { max: 60, message: "Too many emails requested. Try again later." });
  const body = await jsonBody(req);
  const token = String(body?.token ?? "").trim();
  const password = body?.password;
  if (!token) throw new HttpError(400, "This reset link is incomplete.");
  assertPassword(password);

  const { rows } = await query(
    `SELECT id, email, reset_token_expires FROM students WHERE reset_token_hash = $1`,
    [hashToken(token)]
  );
  const row = rows[0];
  if (!row) throw new HttpError(400, "This reset link is invalid or has already been used.");

  if (row.reset_token_expires && new Date(row.reset_token_expires) < new Date()) {
    throw new HttpError(400, "This reset link has expired. Request a new one.");
  }

  await query(
    `UPDATE students
        SET password_hash = $2, reset_token_hash = NULL,
            reset_token_expires = NULL, password_changed_at = now()
      WHERE id = $1`,
    [row.id, await bcrypt.hash(password, 12)]
  );
  await audit("student.password_reset", { uid: row.id });

  return NextResponse.json({ ok: true, email: row.email });
});
