import { NextResponse } from "next/server";
import { requireAdmin, withApi } from "@/lib/server/auth";

export const GET = withApi(async () => {
  requireAdmin();
  return NextResponse.json({ ok: true });
});
