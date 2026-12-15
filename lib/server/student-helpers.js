import { query } from "./db.js";
import { mapOpportunity } from "./models.js";
import { BRANCHES, YEARS } from "./config.js";
import { checkEligibility } from "./eligibility.js";
import { HttpError, publicCompany } from "./util.js";

export const FILE_KINDS = {
  marksheet: ["pdf"],
  cv: ["pdf"],
};

export const isStudentComplete = (s) =>
  !!(
    s.firstName &&
    s.fatherName &&
    s.surname &&
    s.fullName &&
    YEARS.includes(s.year) &&
    BRANCHES.includes(s.branch) &&
    typeof s.cgpa === "number" &&
    s.files?.marksheet &&
    s.files?.cv
  );

const SECRET_FIELDS = ["passwordHash", "passwordChangedAt", "verifySentAt", "resetRequestedAt"];

export function publicStudent(s) {
  const { files = {}, ...rest } = s;
  for (const k of SECRET_FIELDS) delete rest[k];
  return {
    ...rest,
    files: {
      marksheet: !!files.marksheet,
      cv: !!files.cv,
    },
    fileMeta: {
      marksheet: files.marksheet ? { name: files.marksheet.name, updatedAt: files.marksheet.updatedAt } : null,
      cv: files.cv ? { name: files.cv.name, updatedAt: files.cv.updatedAt } : null,
    },
  };
}

export function shapeOpportunity(o, cmap, student, application) {
  const legacy = o.companyId ? publicCompany(cmap[o.companyId]) : null;
  const company = {
    ...(legacy || {}),
    name: o.companyName || legacy?.name || "",
    location: o.companyLocation || legacy?.location || "",
    website: o.companyWebsite || legacy?.website || "",
    industry: o.companyIndustry || legacy?.industry || "",
    description: o.companyDescription || legacy?.description || "",
    contactPerson: o.companyContact || legacy?.contactPerson || "",
    hasNotice: o.hasNotice || !!legacy?.hasNotice,
    hasLogo: !!legacy?.hasLogo,
    archived: !!legacy?.archived,
    attachments: legacy?.attachments || [],
  };
  return {
    ...o,
    company,
    eligibility: checkEligibility(student, o.criteria),
    applicationStatus: application && application.status !== "Withdrawn" ? application.status : null,
    applicationId: application && application.status !== "Withdrawn" ? `${student.id}_${o.id}` : null,
  };
}

export async function loadPublishedOpportunity(id) {
  const { rows } = await query(`SELECT * FROM opportunities WHERE id = $1`, [id]);
  if (!rows.length) {
    throw new HttpError(404, "Opportunity not found");
  }
  if (rows[0].status === "deleted") {
    throw new HttpError(410, "This internship has been deleted by the CS Department.");
  }
  if (rows[0].status !== "published") {
    throw new HttpError(404, "Opportunity not found");
  }
  return mapOpportunity(rows[0]);
}

export function mapCompanyRow(row) {
  return {
    name: row.name,
    website: row.website,
    description: row.description,
    industry: row.industry,
    location: row.location,
    contactPerson: row.contact_person,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    archived: row.archived,
    logo: row.logo,
    notice: row.notice,
    attachments: [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
