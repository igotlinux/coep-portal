import "dotenv/config";
import bcrypt from "bcryptjs";
import { query, closePool } from "../lib/server/db.js";

// Sets (or resets) a student's password directly in the database and marks the
// email verified. Useful for accounts created before the portal managed passwords itself.
//
//   npm run set-password -- student@coeptech.ac.in "new-password"
const [emailArg, password] = process.argv.slice(2);
const email = String(emailArg || "").trim().toLowerCase();

if (!email || !password) {
  console.error('Usage: npm run set-password -- <email> "<password>"');
  process.exit(1);
}
if (password.length < 8 || password.length > 128) {
  console.error("Password must be 8 to 128 characters.");
  process.exit(1);
}

try {
  const { rows } = await query(
    `UPDATE students
        SET password_hash = $2, email_verified = TRUE, verified_at = now(),
            verify_token_hash = NULL, verify_token_expires = NULL,
            reset_token_hash = NULL, reset_token_expires = NULL,
            password_changed_at = now(), updated_at = now()
      WHERE email = $1
      RETURNING id`,
    [email, await bcrypt.hash(password, 12)]
  );

  if (!rows.length) {
    console.error(`No student account found for ${email}.`);
    process.exitCode = 1;
  } else {
    console.log(`Password set and email marked verified for ${email} (uid ${rows[0].id}).`);
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await closePool();
}
