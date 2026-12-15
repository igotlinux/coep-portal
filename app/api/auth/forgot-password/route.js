import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { isCoepEmail } from "@/lib/server/config";
import { newToken, hashToken, RESET_TTL_MS } from "@/lib/server/session";
import { sendPasswordResetEmail } from "@/lib/server/mailer";
import { audit, HttpError } from "@/lib/server/util";
import { withApi, jsonBody } from "@/lib/server/auth";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";

export const POST = withApi(async (req) => {
  checkRateLimit(`mail:${getClientIp(req)}`, { max: 60, message: "Too many emails requested. Try again later." });
  const body = await jsonBody(req);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const generic = { ok: true, message: "If that address has an account, a reset link is on its way." };
  if (!isCoepEmail(email)) return NextResponse.json(generic);

  const { rows } = await query(`SELECT id, reset_requested_at FROM students WHERE email = $1`, [email]);
  const row = rows[0];
  if (!row) return NextResponse.json(generic);
  // Silently respect cooldown without returning 429 so account existence cannot be enumerated.
  if (row.reset_requested_at && Date.now() - new Date(row.reset_requested_at).getTime() < 60 * 1000) {
    return NextResponse.json(generic);
  }

  const token = newToken();
  await query(
    `UPDATE students
        SET reset_token_hash = $2, reset_token_expires = $3, reset_requested_at = now()
      WHERE id = $1`,
    [row.id, hashToken(token), new Date(Date.now() + RESET_TTL_MS)]
  );

  try {
    await sendPasswordResetEmail(email, token);
  } catch (err) {
    console.error("[mail] password reset email failed:", err.message);
    throw new HttpError(503, "Could not send the reset email right now. Try again in a few minutes.");
  }
  await audit("student.password_reset_requested", { uid: row.id });

  return NextResponse.json(generic);
});
