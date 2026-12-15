import jwt from "jsonwebtoken";
import { randomBytes, createHash } from "crypto";

const STUDENT_TTL = "7d";

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET || "";
  if (secret.length < 32) {
    throw new Error("JWT_SECRET must be set in .env and be at least 32 characters.");
  }
  return secret;
}

export function signStudentToken(student) {
  return jwt.sign(
    { role: "student", uid: student.id, email: student.email },
    getJwtSecret(),
    { expiresIn: STUDENT_TTL }
  );
}

export function verifyStudentToken(token) {
  const payload = jwt.verify(token, getJwtSecret());
  if (payload.role !== "student" || !payload.uid) throw new Error("Not a student session");
  return payload;
}

export const newToken = () => randomBytes(32).toString("hex");
export const hashToken = (t) => createHash("sha256").update(String(t)).digest("hex");

export const VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const RESET_TTL_MS = 60 * 60 * 1000; // 1 hour
