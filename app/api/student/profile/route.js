import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { BRANCHES, YEARS } from "@/lib/server/config";
import { HttpError, str } from "@/lib/server/util";
import { jsonBody, requireStudent, withApi } from "@/lib/server/auth";
import { isStudentComplete, publicStudent } from "@/lib/server/student-helpers";

export const PUT = withApi(async (req) => {
  const { uid, student } = await requireStudent(req);
  const body = await jsonBody(req);
  const firstName = str(body?.firstName, 60);
  const fatherName = str(body?.fatherName, 60);
  const surname = str(body?.surname, 60);
  const { year, branch } = body || {};
  const cgpa = Number(body?.cgpa);
  const rawBacklogs = body?.activeBacklogs;
  const activeBacklogs =
    rawBacklogs === undefined || rawBacklogs === "" || rawBacklogs === null ? 0 : Number(rawBacklogs);

  if (!firstName) throw new HttpError(400, "Enter your name.");
  if (!fatherName) throw new HttpError(400, "Enter your father's name.");
  if (!surname) throw new HttpError(400, "Enter your surname.");
  if (!YEARS.includes(year)) throw new HttpError(400, "Choose your current academic year.");
  if (!BRANCHES.includes(branch)) throw new HttpError(400, "Choose your branch.");
  if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10) {
    throw new HttpError(400, "CGPA must be between 0 and 10.");
  }
  if (!Number.isInteger(activeBacklogs) || activeBacklogs < 0 || activeBacklogs > 20) {
    throw new HttpError(400, "Active backlogs must be a whole number (0 or more).");
  }

  const fullName = [firstName, fatherName, surname].join(" ");
  const updates = {
    firstName,
    fatherName,
    surname,
    fullName,
    year,
    branch,
    cgpa: Math.round(cgpa * 100) / 100,
    activeBacklogs,
  };
  const profileComplete = isStudentComplete({ ...student, ...updates });

  await query(
    `UPDATE students
        SET first_name = $2, father_name = $3, surname = $4, full_name = $5,
            year = $6, branch = $7, cgpa = $8,
            active_backlogs = $9, profile_complete = $10, updated_at = now()
      WHERE id = $1`,
    [uid, firstName, fatherName, surname, fullName, year, branch, updates.cgpa, activeBacklogs, profileComplete]
  );

  return NextResponse.json(publicStudent({ ...student, ...updates, profileComplete }));
});
