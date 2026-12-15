import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { isCoepEmail } from "@/lib/server/config";
import { mapStudent } from "@/lib/server/models";
import { signStudentToken } from "@/lib/server/session";
import { HttpError } from "@/lib/server/util";
import { withApi, jsonBody } from "@/lib/server/auth";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { findStudentByEmail, publicUser } from "@/lib/server/auth-helpers";

// Constant-cost dummy hash so nonexistent accounts take the same ~250ms as real accounts.
const DUMMY_HASH = "$2a$12$C6UzMDM.H6dfI/f/IKcEeO7bN8o5C5n5mG/7yI7cI9xK7Z8y2p6aG";

export const POST = withApi(async (req) => {
  const body = await jsonBody(req);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const ip = getClientIp(req);
  checkRateLimit(`login:${ip}:${email}`, { max: 10 });
  if (email) checkRateLimit(`login:acct:${email}`, { max: 20 });

  const password = String(body?.password ?? "");
  if (!isCoepEmail(email)) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw new HttpError(401, "Incorrect email or password.");
  }

  const row = await findStudentByEmail(email);
  const ok = await bcrypt.compare(password, row?.password_hash || DUMMY_HASH);
  if (!row || !ok) {
    throw new HttpError(401, "Incorrect email or password.");
  }
  if (row.disabled) {
    throw new HttpError(403, "This account has been disabled. Contact the Training and Placement Cell.");
  }

  return NextResponse.json({
    ok: true,
    token: signStudentToken({ id: row.id, email: row.email }),
    user: publicUser(mapStudent(row)),
  });
});
