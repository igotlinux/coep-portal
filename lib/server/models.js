import { query } from "./db.js";

// Row -> API shape mappers. The frontend contract is camelCase, so every read goes through here.

function filesFromRows(rows) {
  const files = {};
  for (const r of rows) {
    files[r.kind] = { path: r.path, mime: r.mime, size: r.size, name: r.name, updatedAt: r.updated_at };
  }
  return files;
}

export function mapStudent(row, files = {}) {
  if (!row) return null;
  return {
    id: row.id,
    mis: row.mis,
    email: row.email,
    role: row.role,
    emailVerified: row.email_verified,
    firstName: row.first_name || "",
    fatherName: row.father_name || "",
    surname: row.surname || "",
    fullName: row.full_name,
    year: row.year,
    branch: row.branch,
    cgpa: row.cgpa,
    activeBacklogs: row.active_backlogs,
    cvVersion: row.cv_version,
    profileComplete: row.profile_complete,
    disabled: row.disabled,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    // Credential material: never sent to the browser (stripped in publicStudent).
    passwordHash: row.password_hash,
    passwordChangedAt: row.password_changed_at,
    verifySentAt: row.verify_sent_at,
    resetRequestedAt: row.reset_requested_at,
    files,
  };
}

export async function loadStudentFiles(studentId) {
  const { rows } = await query(
    `SELECT kind, path, mime, size, name, updated_at FROM student_files WHERE student_id = $1`,
    [studentId]
  );
  return filesFromRows(rows);
}

// Bulk variant for admin lists, so we do not run one query per student.
export async function loadStudentFilesMany(studentIds) {
  if (!studentIds.length) return {};
  const { rows } = await query(
    `SELECT student_id, kind, path, mime, size, name, updated_at
       FROM student_files WHERE student_id = ANY($1::text[])`,
    [studentIds]
  );
  const grouped = {};
  for (const r of rows) (grouped[r.student_id] ||= []).push(r);
  return Object.fromEntries(Object.entries(grouped).map(([id, list]) => [id, filesFromRows(list)]));
}

export function mapCompany(row, attachments = []) {
  if (!row) return null;
  return {
    id: row.id,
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
    attachments,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapOpportunity(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: row.company_id || null,
    opportunityType: row.opportunity_type || "Internship",
    companyName: row.company_name || "",
    companyLocation: row.company_location || "",
    companyWebsite: row.company_website || "",
    companyIndustry: row.company_industry || "",
    companyDescription: row.company_description || "",
    companyContact: row.company_contact || "",
    hasNotice: !!row.notice,
    role: row.role,
    openings: row.openings,
    description: row.description,
    responsibilities: row.responsibilities,
    requiredSkills: row.required_skills,
    preferredSkills: row.preferred_skills,
    goodToHaveSkills: row.good_to_have_skills,
    educationalQualifications: row.educational_qualifications,
    eligibleCourses: row.eligible_courses,
    duration: row.duration,
    startDate: row.start_date,
    deadline: row.deadline || "",
    workMode: row.work_mode,
    location: row.location,
    stipendStatus: row.stipend_status,
    stipendAmount: row.stipend_amount,
    stipendFrequency: row.stipend_frequency,
    fullTimeConversion: row.full_time_conversion,
    benefits: row.benefits,
    selectionProcess: row.selection_process,
    interviewDetails: row.interview_details,
    interviewRounds: row.interview_rounds,
    documentsRequired: row.documents_required,
    howToApply: row.how_to_apply,
    externalLink: row.external_link,
    termsAndConditions: row.terms_and_conditions,
    policy: row.policy,
    status: row.status,
    criteria: {
      minCgpa: row.min_cgpa,
      branches: row.branches || [],
      years: row.years || [],
      backlogRestriction: row.backlog_restriction,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// camelCase body field -> opportunities column. Shared by the admin routes and the seed script.
export const OPP_COLUMNS = {
  opportunityType: "opportunity_type",
  companyName: "company_name",
  companyLocation: "company_location",
  companyWebsite: "company_website",
  companyIndustry: "company_industry",
  companyDescription: "company_description",
  companyContact: "company_contact",
  role: "role",
  openings: "openings",
  description: "description",
  responsibilities: "responsibilities",
  requiredSkills: "required_skills",
  preferredSkills: "preferred_skills",
  goodToHaveSkills: "good_to_have_skills",
  educationalQualifications: "educational_qualifications",
  eligibleCourses: "eligible_courses",
  duration: "duration",
  startDate: "start_date",
  deadline: "deadline",
  workMode: "work_mode",
  location: "location",
  stipendStatus: "stipend_status",
  stipendAmount: "stipend_amount",
  stipendFrequency: "stipend_frequency",
  fullTimeConversion: "full_time_conversion",
  benefits: "benefits",
  selectionProcess: "selection_process",
  interviewDetails: "interview_details",
  interviewRounds: "interview_rounds",
  documentsRequired: "documents_required",
  howToApply: "how_to_apply",
  externalLink: "external_link",
  termsAndConditions: "terms_and_conditions",
  policy: "policy",
  status: "status",
};

export function oppColumns(o) {
  const cols = [];
  const vals = [];
  for (const [key, col] of Object.entries(OPP_COLUMNS)) {
    cols.push(col);
    vals.push(key === "deadline" ? o[key] || null : o[key]);
  }
  cols.push("min_cgpa", "branches", "years", "backlog_restriction");
  vals.push(o.criteria.minCgpa, o.criteria.branches, o.criteria.years, o.criteria.backlogRestriction);
  return { cols, vals };
}

export function mapApplication(row) {
  if (!row) return null;
  return {
    id: row.id,
    studentId: row.student_id,
    opportunityId: row.opportunity_id,
    companyId: row.company_id || null,
    companyName: row.company_name || "",
    opportunityType: row.opportunity_type || "Internship",
    role: row.role,
    cvToken: row.cv_token || "",
    status: row.status,
    eligibility: row.eligibility,
    snapshot: row.snapshot,
    history: row.history || [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
