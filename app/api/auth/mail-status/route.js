import { NextResponse } from "next/server";
import { mailConfigured } from "@/lib/server/mailer";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ configured: mailConfigured });
}
