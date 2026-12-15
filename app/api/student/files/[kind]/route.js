import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { fileResponse, readUploadedFile, removeStored, saveFile } from "@/lib/server/files";
import { HttpError, now } from "@/lib/server/util";
import { requireStudent, withApi } from "@/lib/server/auth";
import { FILE_KINDS, isStudentComplete, publicStudent } from "@/lib/server/student-helpers";

export const POST = withApi(async (req, { params }) => {
  const { kind } = params;
  if (!FILE_KINDS[kind]) throw new HttpError(404, "Unknown file type");
  const { uid, student } = await requireStudent(req);
  const { buffer, originalName } = await readUploadedFile(req);

  const meta = await saveFile(`students/${uid}`, kind, buffer, FILE_KINDS[kind], originalName);
  const old = student.files?.[kind];
  const files = { ...(student.files || {}), [kind]: { ...meta, updatedAt: now() } };
  const profileComplete = isStudentComplete({ ...student, files });
  const cvVersion = kind === "cv" ? (student.cvVersion || 0) + 1 : student.cvVersion || 0;

  await query(
    `INSERT INTO student_files (student_id, kind, path, mime, size, name, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, now())
     ON CONFLICT (student_id, kind) DO UPDATE
       SET path = EXCLUDED.path, mime = EXCLUDED.mime, size = EXCLUDED.size,
           name = EXCLUDED.name, updated_at = now()`,
    [uid, kind, meta.path, meta.mime, meta.size, meta.name]
  );
  await query(
    `UPDATE students SET cv_version = $2, profile_complete = $3, updated_at = now() WHERE id = $1`,
    [uid, cvVersion, profileComplete]
  );
  await removeStored(old);

  return NextResponse.json(publicStudent({ ...student, files, profileComplete, cvVersion }));
});

export const GET = withApi(async (req, { params }) => {
  const { student } = await requireStudent(req);
  const meta = student.files?.[params.kind];
  if (!meta) throw new HttpError(404, "File not found");
  return fileResponse(meta, params.kind);
});
