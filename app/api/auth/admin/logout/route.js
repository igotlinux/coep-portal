import { NextResponse } from "next/server";
import { isSecureRequest } from "@/lib/server/auth";

export async function POST(req) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("admin_session", "", {
    httpOnly: true,
    sameSite: "strict",
    secure: isSecureRequest(req),
    maxAge: 0,
    path: "/",
  });
  return res;
}
