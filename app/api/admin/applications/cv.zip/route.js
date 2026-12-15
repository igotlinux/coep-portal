import fs from "fs";
import archiver from "archiver";
import { PassThrough } from "stream";
import { absPath } from "@/lib/server/files";
import { audit, HttpError } from "@/lib/server/util";
import { requireAdmin, withApi } from "@/lib/server/auth";
import { loadApplications } from "@/lib/server/admin-helpers";

export const GET = withApi(async (req) => {
  requireAdmin();
  const sp = req.nextUrl.searchParams;
  const opportunityId = sp.get("opportunityId");
  if (!opportunityId) throw new HttpError(400, "Choose an opportunity first.");

  const candidates = (await loadApplications(sp)).filter((a) => a._cv && a.status !== "Withdrawn");
  const rows = candidates.filter((a) => {
    try {
      return fs.existsSync(absPath(a._cv.path));
    } catch {
      return false;
    }
  });
  if (!rows.length) throw new HttpError(404, "No CVs available to download for this selection.");

  const zipBuffer = await new Promise((resolve, reject) => {
    const chunks = [];
    const stream = new PassThrough();
    stream.on("data", (c) => chunks.push(c));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);

    const zip = archiver("zip");
    zip.on("error", reject);
    zip.pipe(stream);
    for (const a of rows) {
      zip.file(absPath(a._cv.path), {
        name: `${a.student.mis}_${String(a.student.fullName).replace(/[^\w]+/g, "_")}.pdf`,
      });
    }
    zip.finalize();
  });

  await audit("applications.cv_zip", { opportunityId, count: rows.length });
  return new Response(zipBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="cvs.zip"',
    },
  });
});
