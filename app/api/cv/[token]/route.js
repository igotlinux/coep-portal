import { query } from "@/lib/server/db";
import { fileResponse } from "@/lib/server/files";
import { HttpError } from "@/lib/server/util";
import { withApi } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export const GET = withApi(async (req, { params }) => {
  const token = String(params.token || "").trim();
  if (!/^[a-f0-9]{32,64}$/i.test(token)) {
    throw new HttpError(404, "CV not found");
  }

  const { rows } = await query(`SELECT snapshot FROM applications WHERE cv_token = $1`, [token]);
  const snapshot = rows[0]?.snapshot;
  if (!snapshot?.cv) throw new HttpError(404, "CV not found");

  const label = `${snapshot.mis || "student"}-${snapshot.fullName || "cv"}`;
  return fileResponse(snapshot.cv, label);
});
