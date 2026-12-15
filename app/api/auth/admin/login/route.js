import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHash, timingSafeEqual } from "crypto";
import { audit, HttpError } from "@/lib/server/util";
import { getJwtSecret } from "@/lib/server/session";
import { isSecureRequest, jsonBody, withApi } from "@/lib/server/auth";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";

const sha = (s) => createHash("sha256").update(String(s)).digest();
const safeEqual = (a, b) => timingSafeEqual(sha(a), sha(b));

export const POST = withApi(async (req) => {
  const body = await jsonBody(req);
  const { username, password } = body || {};
  const userKey = String(username ?? "").toLowerCase();
  checkRateLimit(`adminlogin:${getClientIp(req)}:${userKey}`, { max: 10 });
  checkRateLimit(`adminlogin:acct:${userKey}`, { max: 15 });

  const expectedUser = process.env.ADMIN_USERNAME || "";
  const expectedHash = process.env.ADMIN_PASSWORD_HASH || "";
  if (!expectedUser || !expectedHash) {
    throw new HttpError(500, "Admin credentials are not configured on the server.");
  }

  const userOk = safeEqual(username ?? "", expectedUser);
  const passOk = await bcrypt.compare(String(password ?? ""), expectedHash);
  if (!userOk || !passOk) {
    throw new HttpError(401, "Incorrect username or password.");
  }

  const token = jwt.sign({ role: "admin", username: expectedUser }, getJwtSecret(), {
    expiresIn: "8h",
  });

  const res = NextResponse.json({ ok: true });
  res.cookies.set("admin_session", token, {
    httpOnly: true,
    sameSite: "strict",
    secure: isSecureRequest(req),
    maxAge: 8 * 60 * 60,
    path: "/",
  });
  await audit("admin.login", { username: expectedUser });
  return res;
});
