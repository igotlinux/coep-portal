import { NextResponse } from "next/server";
import { getPublicOrigin } from "@/lib/server/util";
import { requireAdmin, withApi } from "@/lib/server/auth";
import { loadApplications } from "@/lib/server/admin-helpers";

const strip = ({ _cv, ...rest }) => rest;

export const GET = withApi(async (req) => {
  requireAdmin();
  const origin = getPublicOrigin(req);
  const rows = await loadApplications(req.nextUrl.searchParams);
  return NextResponse.json(
    rows.map((r) => ({
      ...strip(r),
      cvUrl: r.cvToken ? `${origin}/api/cv/${r.cvToken}` : "",
    }))
  );
});
