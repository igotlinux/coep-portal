import { NextResponse } from "next/server";
import { authenticateStudent, withApi } from "@/lib/server/auth";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { assertSendCooldown, issueVerification } from "@/lib/server/auth-helpers";

export const POST = withApi(async (req) => {
  checkRateLimit(`mail:${getClientIp(req)}`, { max: 60, message: "Too many emails requested. Try again later." });
  const { uid, student } = await authenticateStudent(req);
  if (student.emailVerified) {
    return NextResponse.json({ ok: true, alreadyVerified: true });
  }
  assertSendCooldown(student.verifySentAt);
  const mailSent = await issueVerification(uid, student.email);
  return NextResponse.json({ ok: true, mailSent });
});
