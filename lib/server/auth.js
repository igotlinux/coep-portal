import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { query } from "./db.js";
import { isCoepEmail } from "./config.js";
import { getJwtSecret, verifyStudentToken } from "./session.js";
import { HttpError } from "./util.js";
import { mapStudent, loadStudentFiles } from "./models.js";

export async function authenticateStudent(req) {
  const header = req.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new HttpError(401, "Please sign in.");

  let payload;
  try {
    payload = verifyStudentToken(token);
  } catch {
    throw new HttpError(401, "Session expired. Please sign in again.");
  }

  const { rows } = await query(`SELECT * FROM students WHERE id = $1`, [payload.uid]);
  if (!rows.length) throw new HttpError(403, "No student account found.");

  const files = await loadStudentFiles(payload.uid);
  const student = mapStudent(rows[0], files);

  if (!isCoepEmail(student.email)) {
    throw new HttpError(403, "Only @coeptech.ac.in accounts can use this portal.");
  }
  if (student.disabled) {
    throw new HttpError(403, "This account has been disabled. Contact the Training and Placement Cell.");
  }
  if (student.passwordChangedAt && payload.iat) {
    const changedMs = new Date(student.passwordChangedAt).getTime();
    if (payload.iat * 1000 < changedMs - 1000) {
      throw new HttpError(401, "Session expired after password change. Please sign in again.");
    }
  }

  return { uid: payload.uid, student };
}

export async function requireStudent(req) {
  const ctx = await authenticateStudent(req);
  if (!ctx.student.emailVerified) {
    throw new HttpError(403, "Verify your COEP email to continue.", "email_not_verified");
  }
  return ctx;
}

export async function requireCompleteStudent(req) {
  const ctx = await requireStudent(req);
  if (!ctx.student.profileComplete) {
    throw new HttpError(403, "Complete your profile first.", "profile_incomplete");
  }
  return ctx;
}

export function requireAdmin(req) {
  if (req && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const fetchSite = req.headers.get("sec-fetch-site");
    if (fetchSite && !["same-origin", "same-site", "none"].includes(fetchSite)) {
      throw new HttpError(403, "Cross-site request blocked.");
    }
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    if (origin && host) {
      try {
        if (new URL(origin).host !== host) throw new Error("origin mismatch");
      } catch {
        throw new HttpError(403, "Cross-site request blocked.");
      }
    }
  }
  const cookie = cookies().get("admin_session")?.value || "";
  try {
    const payload = jwt.verify(cookie, getJwtSecret());
    if (payload.role !== "admin") throw new Error("not admin");
    return payload;
  } catch {
    throw new HttpError(401, "Admin sign-in required.");
  }
}

export function isSecureRequest(req) {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  if ((process.env.CLIENT_ORIGIN || "").startsWith("https://")) return true;
  return req.headers.get("x-forwarded-proto") === "https";
}

export function withApi(handler) {
  return async function routeHandler(req, context) {
    try {
      return await handler(req, context);
    } catch (err) {
      if (err?.digest === "DYNAMIC_SERVER_USAGE") throw err;
      if (err instanceof HttpError || err?.status) {
        return NextResponse.json(
          { error: err.message, ...(err.code ? { code: err.code } : {}) },
          { status: err.status || 500 }
        );
      }
      console.error("[api]", err);
      return NextResponse.json({ error: "Something went wrong on our side." }, { status: 500 });
    }
  };
}

export async function jsonBody(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}
