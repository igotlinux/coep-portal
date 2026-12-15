import bcrypt from "bcryptjs";

const pw = process.argv[2];
if (!pw || pw.length < 10) {
  console.error('Usage: npm run hash-password -- "a-password-of-10+-characters"');
  process.exit(1);
}
const hash = bcrypt.hashSync(pw, 12);
console.log("Raw hash:", hash);
console.log("For .env (Next.js escapes $):", `ADMIN_PASSWORD_HASH=${hash.replace(/\$/g, "\\$")}`);
