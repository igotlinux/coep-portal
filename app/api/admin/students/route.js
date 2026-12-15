import { NextResponse } from "next/server";
import { requireAdmin, withApi } from "@/lib/server/auth";
import { filteredStudents } from "@/lib/server/admin-helpers";

export const GET = withApi(async (req) => {
  requireAdmin();
  return NextResponse.json(await filteredStudents(req.nextUrl.searchParams));
});
