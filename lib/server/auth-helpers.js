import { query } from "./db.js";
import { isCoepEmail } from "./config.js";
import { HttpError } from "./util.js";
import { newToken, hashToken, VERIFY_TTL_MS } from "./session.js";
import { sendVerificationEmail } from "./mailer.js";

export const SEND_COOLDOWN_MS = 60 * 1000;

export function assertSendCooldown(lastAt) {
  if (!lastAt) return;
  const elapsed = Date.now() - new Date(lastAt).getTime();
  if (elapsed >= 0 && elapsed < SEND_COOLDOWN_MS) {
    const wait = Math.ceil((SEND_COOLDOWN_MS - elapsed) / 1000);
    throw new HttpError(429, `Please wait ${wait}s before requesting another email.`);
  }
}

export const publicUser = (s) => ({ uid: s.id, email: s.email, emailVerified: !!s.emailVerified });

export function assertPassword(password) {
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw new HttpError(400, "Password must be 8 to 128 characters.");
  }
}

export async function findStudentByEmail(email) {
  const { rows } = await query(`SELECT * FROM students WHERE email = $1`, [email]);
  return rows[0] || null;
}

export async function checkRegistrationAvailability(mis, email) {
  if (!/^\d{6,12}$/.test(mis)) {
    throw new HttpError(400, "MIS number must contain digits only (6 to 12 digits).");
  }
  if (!isCoepEmail(email)) {
    throw new HttpError(400, "Only @coeptech.ac.in email addresses are permitted.");
  }
  const { rows } = await query(
    `SELECT mis, email FROM students WHERE mis = $1 OR email = $2 LIMIT 1`,
    [mis, email]
  );
  if (rows.length) {
    throw new HttpError(
      409,
      rows[0].mis === mis ? "This MIS number already has an account." : "This email already has an account."
    );
  }
}

export async function issueVerification(uid, email) {
  const token = newToken();
  await query(
    `UPDATE students
        SET verify_token_hash = $2, verify_token_expires = $3, verify_sent_at = now()
      WHERE id = $1`,
    [uid, hashToken(token), new Date(Date.now() + VERIFY_TTL_MS)]
  );
  try {
    await sendVerificationEmail(email, token);
    return true;
  } catch (err) {
    console.error("[mail] verification email failed:", err.message);
    return false;
  }
}
