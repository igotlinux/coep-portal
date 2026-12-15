import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { fileResponse, readUploadedFile, removeStored, saveFile } from "@/lib/server/files";
import { audit, HttpError } from "@/lib/server/util";
import { requireAdmin, withApi } from "@/lib/server/auth";

export const POST = withApi(async (req, { params }) => {
  requireAdmin(req);
  const { rows } = await query(`SELECT notice FROM opportunities WHERE id = $1`, [params.id]);
  if (!rows.length) throw new HttpError(404, "Opportunity not found");
  const { buffer, originalName } = await readUploadedFile(req);
  const meta = await saveFile(`opportunities/${params.id}`, "notice", buffer, ["pdf"], originalName);
  await removeStored(rows[0].notice);
  await query(`UPDATE opportunities SET notice = $2::jsonb, updated_at = now() WHERE id = $1`, [
    params.id,
    JSON.stringify(meta),
  ]);
  await audit("opportunity.notice", { id: params.id });
  return NextResponse.json({ ok: true });
});

export const GET = withApi(async (req, { params }) => {
  requireAdmin();
  const { rows } = await query(
    `SELECT o.notice AS opp_notice, o.company_name, c.notice AS comp_notice, c.name AS comp_name
       FROM opportunities o
       LEFT JOIN companies c ON c.id = o.company_id
      WHERE o.id = $1`,
    [params.id]
  );
  if (!rows.length) throw new HttpError(404, "Opportunity not found");
  const meta = rows[0].opp_notice || rows[0].comp_notice;
  if (!meta) throw new HttpError(404, "No notice attached");
  return fileResponse(meta, `${rows[0].company_name || rows[0].comp_name || "company"}-notice`);
});

export const DELETE = withApi(async (req, { params }) => {
  requireAdmin(req);
  const { rows } = await query(`SELECT notice FROM opportunities WHERE id = $1`, [params.id]);
  if (!rows.length) throw new HttpError(404, "Opportunity not found");
  await removeStored(rows[0].notice);
  await query(`UPDATE opportunities SET notice = NULL, updated_at = now() WHERE id = $1`, [params.id]);
  await audit("opportunity.notice_delete", { id: params.id });
  return NextResponse.json({ ok: true });
});
