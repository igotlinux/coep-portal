import { NextResponse } from "next/server";
import { authenticateStudent, withApi } from "@/lib/server/auth";
import { publicUser } from "@/lib/server/auth-helpers";

export const GET = withApi(async (req) => {
  const { student } = await authenticateStudent(req);
  return NextResponse.json(publicUser(student));
});
