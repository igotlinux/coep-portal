import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { query } from "@/lib/server/db";
import { audit, HttpError } from "@/lib/server/util";
import { signStudentToken } from "@/lib/server/session";
import { withApi, jsonBody } from "@/lib/server/auth";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { assertPassword, checkRegistrationAvailability, issueVerification } from "@/lib/server/auth-helpers";

export const POST = withApi(async (req) => {
  checkRateLimit(`reg:${getClientIp(req)}`, { max: 50 });
  const body = await jsonBody(req);
  const mis = String(body?.mis ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = body?.password;

  await checkRegistrationAvailability(mis, email);
  assertPassword(password);

  const uid = randomBytes(16).toString("hex");
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    await query(
      `INSERT INTO students (id, mis, email, password_hash, role, email_verified)
       VALUES ($1, $2, $3, $4, 'student', FALSE)`,
      [uid, mis, email, passwordHash]
    );
  } catch (err) {
    if (err.code === "23505") {
      if (err.constraint === "students_mis_key") {
        throw new HttpError(409, "This MIS number already has an account.");
      }
      if (err.constraint === "students_email_key") {
        throw new HttpError(409, "This email already has an account.");
      }
      throw new HttpError(409, "This account already exists.");
    }
    throw err;
  }

  const mailSent = await issueVerification(uid, email);
  await audit("student.register", { uid, mis, email, mailSent });

  return NextResponse.json(
    {
      ok: true,
      token: signStudentToken({ id: uid, email }),
      user: { uid, email, emailVerified: false },
      mailSent,
    },
    { status: 201 }
  );
});
