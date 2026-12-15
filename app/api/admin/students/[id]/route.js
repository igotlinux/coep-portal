import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { audit, deleteStudentRecord, HttpError } from "@/lib/server/util";
import { jsonBody, requireAdmin, withApi } from "@/lib/server/auth";

export const PATCH = withApi(async (req, { params }) => {
  requireAdmin(req);
  const body = await jsonBody(req);
  const disabled = !!body?.disabled;
  const { rowCount } = await query(
    `UPDATE students SET disabled = $2, updated_at = now() WHERE id = $1`,
    [params.id, disabled]
  );
  if (!rowCount) throw new HttpError(404, "Student not found");
  await audit(disabled ? "student.disable" : "student.enable", { studentId: params.id });
  return NextResponse.json({ ok: true });
});

export const DELETE = withApi(async (req, { params }) => {
  requireAdmin(req);
  const { student } = await deleteStudentRecord(params.id);
  await audit("student.delete", { studentId: params.id, mis: student.mis, email: student.email });
  return NextResponse.json({ ok: true });
});
