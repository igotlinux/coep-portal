import { NextResponse } from "next/server";
import { BRANCHES, YEARS } from "@/lib/server/config";
import { requireStudent, withApi } from "@/lib/server/auth";
import { publicStudent } from "@/lib/server/student-helpers";

export const GET = withApi(async (req) => {
  const { student } = await requireStudent(req);
  return NextResponse.json({ ...publicStudent(student), branches: BRANCHES, years: YEARS });
});
