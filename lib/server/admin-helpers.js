import { query } from "./db.js";
import { mapApplication, mapStudent, loadStudentFilesMany } from "./models.js";
import {
  BRANCHES,
  YEARS,
  WORK_MODES,
  STIPEND_STATUS,
  FREQUENCY,
  FULL_TIME,
  POLICIES,
  OPP_STATUS,
  OPP_TYPES,
  BACKLOG_POLICIES,
} from "./config.js";
import { str, pickEnum, HttpError } from "./util.js";

export const adminStudent = (s) => ({
  id: s.id,
  mis: s.mis,
  email: s.email,
  firstName: s.firstName,
  fatherName: s.fatherName,
  surname: s.surname,
  fullName: s.fullName,
  year: s.year,
  branch: s.branch,
  cgpa: s.cgpa,
  activeBacklogs: s.activeBacklogs ?? 0,
  profileComplete: s.profileComplete,
  disabled: !!s.disabled,
  createdAt: s.createdAt,
  files: {
    marksheet: !!s.files?.marksheet,
    cv: !!s.files?.cv,
  },
});

export async function filteredStudents(sp) {
  const where = [];
  const params = [];

  const qText = str(sp.get("q"), 100);
  const branch = sp.get("branch") || "";
  const year = sp.get("year") || "";
  const minCgpa = sp.get("minCgpa");
  const incomplete = sp.get("incomplete");

  if (qText) {
    params.push(`%${qText}%`);
    const p = `$${params.length}`;
    where.push(
      `(mis ILIKE ${p} OR full_name ILIKE ${p} OR first_name ILIKE ${p} OR father_name ILIKE ${p} OR surname ILIKE ${p} OR email ILIKE ${p})`
    );
  }
  if (branch) {
    params.push(branch);
    where.push(`branch = $${params.length}`);
  }
  if (year) {
    params.push(year);
    where.push(`year = $${params.length}`);
  }
  if (minCgpa !== null && minCgpa !== "") {
    const n = Number(minCgpa);
    if (Number.isFinite(n)) {
      params.push(n);
      where.push(`cgpa >= $${params.length}`);
    }
  }
  if (incomplete) where.push("profile_complete = FALSE");

  const { rows } = await query(
    `SELECT * FROM students ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY created_at DESC`,
    params
  );

  const filesById = await loadStudentFilesMany(rows.map((r) => r.id));
  return rows.map((r) => adminStudent(mapStudent(r, filesById[r.id] || {})));
}

export function companyFromBody(b) {
  const name = str(b.name, 150);
  if (!name) throw new HttpError(400, "Company name is required.");
  return {
    name,
    website: str(b.website, 300),
    description: str(b.description, 5000),
    industry: str(b.industry, 100),
    location: str(b.location, 200),
    contactPerson: str(b.contactPerson, 100),
    contactEmail: str(b.contactEmail, 200),
    contactPhone: str(b.contactPhone, 40),
  };
}

function safeUrl(v, { allowMailto = false } = {}) {
  const s = str(v, 300);
  if (!s) return "";
  try {
    const u = new URL(s);
    const allowed = allowMailto ? ["http:", "https:", "mailto:"] : ["http:", "https:"];
    if (!allowed.includes(u.protocol)) {
      throw new HttpError(400, allowMailto ? "URL must start with https://, http://, or mailto:." : "Website URL must start with https:// or http://.");
    }
    return s;
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(400, "Enter a valid URL (including https://).");
  }
}

export function oppFromBody(b) {
  const companyName = str(b.companyName, 150);
  const role = str(b.role, 150);
  if (!companyName) throw new HttpError(400, "Company name is required.");
  if (!role) throw new HttpError(400, "Role is required.");
  const deadline = /^\d{4}-\d{2}-\d{2}$/.test(String(b.deadline || "")) ? String(b.deadline) : null;
  if (!deadline) throw new HttpError(400, "Application deadline is required.");
  const min = b.minCgpa === "" || b.minCgpa == null ? null : Number(b.minCgpa);
  if (min !== null && !(min >= 0 && min <= 10)) {
    throw new HttpError(400, "Minimum CGPA must be between 0 and 10.");
  }
  const list = (v, allowed) => (Array.isArray(v) ? v.filter((x) => allowed.includes(x)) : []);
  return {
    opportunityType: pickEnum(b.opportunityType, OPP_TYPES, "Internship"),
    companyName,
    companyLocation: str(b.companyLocation, 200),
    companyWebsite: safeUrl(b.companyWebsite),
    companyIndustry: str(b.companyIndustry, 100),
    companyDescription: str(b.companyDescription, 5000),
    companyContact: str(b.companyContact, 200),
    role,
    openings: str(b.openings, 40),
    description: str(b.description, 5000),
    responsibilities: str(b.responsibilities, 5000),
    requiredSkills: str(b.requiredSkills, 2000),
    preferredSkills: str(b.preferredSkills, 2000),
    goodToHaveSkills: str(b.goodToHaveSkills, 2000),
    educationalQualifications: str(b.educationalQualifications, 1000),
    eligibleCourses: str(b.eligibleCourses, 1000),
    duration: str(b.duration, 100),
    startDate: str(b.startDate, 80),
    deadline,
    workMode: pickEnum(b.workMode, WORK_MODES, "Not confirmed"),
    location: str(b.location, 200),
    stipendStatus: pickEnum(b.stipendStatus, STIPEND_STATUS, "Not confirmed"),
    stipendAmount: str(b.stipendAmount, 40),
    stipendFrequency: pickEnum(b.stipendFrequency, FREQUENCY, "Monthly"),
    fullTimeConversion: pickEnum(b.fullTimeConversion, FULL_TIME, "Not confirmed"),
    benefits: str(b.benefits, 2000),
    selectionProcess: str(b.selectionProcess, 2000),
    interviewDetails: str(b.interviewDetails, 2000),
    interviewRounds: str(b.interviewRounds, 60),
    documentsRequired: str(b.documentsRequired, 1000),
    howToApply: str(b.howToApply, 2000),
    externalLink: safeUrl(b.externalLink, { allowMailto: true }),
    termsAndConditions: str(b.termsAndConditions, 3000),
    policy: pickEnum(b.policy, POLICIES, "flexible"),
    status: pickEnum(b.status, OPP_STATUS, "draft"),
    criteria: {
      minCgpa: min,
      branches: list(b.branches, BRANCHES),
      years: list(b.years, YEARS),
      backlogRestriction: pickEnum(b.backlogRestriction, BACKLOG_POLICIES, "Not specified"),
    },
  };
}

export async function assertCompany(id) {
  if (!id) throw new HttpError(400, "Choose a valid company.");
  const { rows } = await query(`SELECT id FROM companies WHERE id = $1`, [String(id)]);
  if (!rows.length) throw new HttpError(400, "Choose a valid company.");
}

export async function loadApplications(sp) {
  const where = ["a.status NOT IN ('Withdrawn', 'Not Interested')"];
  const params = [];
  const add = (sql, value) => {
    params.push(value);
    where.push(sql.replace("$?", `$${params.length}`));
  };

  for (const [param, sql] of [
    ["companyId", "a.company_id = $?"],
    ["opportunityId", "a.opportunity_id = $?"],
    ["branch", "a.snapshot->>'branch' = $?"],
    ["year", "a.snapshot->>'year' = $?"],
    ["eligibility", "a.eligibility->>'label' = $?"],
  ]) {
    const val = sp.get(param);
    if (val) add(sql, val);
  }

  const { rows } = await query(
    `SELECT a.*, COALESCE(NULLIF(a.company_name, ''), NULLIF(o.company_name, ''), c.name, '') AS resolved_company,
            COALESCE(NULLIF(a.opportunity_type, ''), NULLIF(o.opportunity_type, ''), 'Internship') AS resolved_type
       FROM applications a
       LEFT JOIN opportunities o ON o.id = a.opportunity_id
       LEFT JOIN companies c ON c.id = COALESCE(a.company_id, o.company_id)
       ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY a.created_at DESC`,
    params
  );

  return rows.map((r) => {
    const a = mapApplication(r);
    return {
      id: a.id,
      opportunityId: a.opportunityId,
      companyId: a.companyId,
      opportunityType: r.resolved_type || "Internship",
      role: a.role,
      companyName: r.resolved_company || "",
      cvToken: a.cvToken || "",
      status: a.status,
      eligibility: a.eligibility,
      createdAt: a.createdAt,
      student: { ...a.snapshot, cv: undefined },
      _cv: a.snapshot?.cv,
    };
  });
}
