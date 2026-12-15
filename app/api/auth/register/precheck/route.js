import { NextResponse } from "next/server";
import { withApi, jsonBody } from "@/lib/server/auth";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { assertPassword, checkRegistrationAvailability } from "@/lib/server/auth-helpers";

export const POST = withApi(async (req) => {
  checkRateLimit(`reg:${getClientIp(req)}`, { max: 50 });
  const body = await jsonBody(req);
  const mis = String(body?.mis ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  await checkRegistrationAvailability(mis, email);
  assertPassword(body?.password);
  return NextResponse.json({ ok: true });
});
