import "dotenv/config";
import { query, closePool } from "../lib/server/db.js";
import { oppColumns } from "../lib/server/models.js";
import { BRANCHES, YEARS } from "../lib/server/config.js";

const CSE = BRANCHES[0]; // "Computer Science and Engineering (CSE)"
const FINAL_YEAR = YEARS[3]; // "Final Year"

const COMPANIES = [
  {
    id: "seed_redefined",
    name: "Redefined Pvt. Ltd.",
    website: "",
    description: "Technology company based in Amanora, Pune offering a paid CTO internship.",
    industry: "Technology",
    location: "Amanora, Pune",
    contactPerson: "Rahul, Founder",
    contactEmail: "",
    contactPhone: "",
    archived: false,
    attachments: [],
  },
  {
    id: "seed_renu",
    name: "Renu Electronics",
    website: "https://www.renuelectronics.com",
    description: "Industrial automation and electronics company.",
    industry: "Electronics & Automation",
    location: "Pune",
    contactPerson: "",
    contactEmail: "",
    contactPhone: "",
    archived: false,
    attachments: [],
  },
  {
    id: "seed_tuskndot",
    name: "Tusk & Dot",
    website: "https://tuskndot.com",
    description: "Technology / Mobile Applications / Digital Products company.",
    industry: "Technology / Mobile Applications / Digital Products",
    location: "Pune, Maharashtra",
    contactPerson: "Hiring Team",
    contactEmail: "hello@tuskndot.com",
    contactPhone: "",
    archived: false,
    attachments: [],
  },
];

const OPPORTUNITIES = [
  {
    id: "seed_redefined_cto",
    companyId: "seed_redefined",
    role: "CTO",
    openings: "Not specified",
    description: "Paid internship opportunity at Redefined Pvt. Ltd. (Amanora, Pune). Eligibility based on the supplied company communication.",
    responsibilities: "Lead engineering initiatives and product architecture alongside the founder.",
    requiredSkills: "",
    preferredSkills: "",
    goodToHaveSkills: "",
    educationalQualifications: "",
    eligibleCourses: "B.Tech",
    duration: "6+ months",
    startDate: "ASAP",
    deadline: "",
    workMode: "Hybrid",
    location: "Amanora, Pune (On-site / Hybrid)",
    stipendStatus: "Paid",
    stipendAmount: "30000",
    stipendFrequency: "Monthly",
    fullTimeConversion: "Not confirmed",
    benefits: "",
    selectionProcess: "",
    interviewDetails: "",
    interviewRounds: "",
    documentsRequired: "CV / Resume",
    howToApply: "Apply through the COEP Internship Portal.",
    externalLink: "",
    termsAndConditions: "",
    policy: "flexible",
    status: "published",
    criteria: {
      minCgpa: null,
      branches: [CSE],
      years: [FINAL_YEAR],
      backlogRestriction: "Not specified",
    },
  },
  {
    id: "seed_renu_cse",
    companyId: "seed_renu",
    role: "CSE Intern",
    openings: "3",
    description: "Computer Science Engineering internship at Renu Electronics. The year for the proposed January start date needs confirmation.",
    responsibilities: "Software and systems development support for Renu Electronics engineering teams.",
    requiredSkills: "",
    preferredSkills: "",
    goodToHaveSkills: "",
    educationalQualifications: "",
    eligibleCourses: "B.Tech",
    duration: "Not specified",
    startDate: "Potentially 2 January",
    deadline: "",
    workMode: "Not confirmed",
    location: "Pune",
    stipendStatus: "Not confirmed",
    stipendAmount: "",
    stipendFrequency: "Not confirmed",
    fullTimeConversion: "Not confirmed",
    benefits: "",
    selectionProcess: "Possible shortlisting and interview",
    interviewDetails: "",
    interviewRounds: "",
    documentsRequired: "CV submission required",
    howToApply: "Apply through the COEP Internship Portal with your CV.",
    externalLink: "",
    termsAndConditions: "",
    policy: "flexible",
    status: "published",
    criteria: {
      minCgpa: null,
      branches: [CSE],
      years: [FINAL_YEAR],
      backlogRestriction: "Not specified",
    },
  },
  {
    id: "seed_tusk_mobile",
    companyId: "seed_tuskndot",
    role: "Mobile App Development Intern – Android/iOS",
    openings: "",
    description: "Build and debug mobile applications at Tusk & Dot.",
    responsibilities: "Kotlin, Android SDK, Jetpack Compose development; API integration and testing; Figma implementation; debugging and application development.",
    requiredSkills: "Kotlin, Android SDK, Jetpack Compose, API integration and testing, Figma implementation, Debugging",
    preferredSkills: "Communication and teamwork skills, Self-motivation and problem-solving",
    goodToHaveSkills: "",
    educationalQualifications: "Relevant degree or equivalent qualification. Freshers and students welcome.",
    eligibleCourses: "",
    duration: "6–12 months",
    startDate: "",
    deadline: "",
    workMode: "Remote",
    location: "Remote-first / As mutually agreed (Pune, Maharashtra)",
    stipendStatus: "Not confirmed",
    stipendAmount: "",
    stipendFrequency: "Not confirmed",
    fullTimeConversion: "Yes",
    benefits: "Mentorship, Real-world product experience, Internship completion certificate, Performance-based recommendation, Potential full-time opportunity",
    selectionProcess: "Stipend and terms communicated during selection.",
    interviewDetails: "",
    interviewRounds: "",
    documentsRequired: "CV / Resume",
    howToApply: "Apply via portal or contact hello@tuskndot.com as instructed.",
    externalLink: "mailto:hello@tuskndot.com",
    termsAndConditions: "Full-time conversion dependent on performance and business requirements.",
    policy: "flexible",
    status: "published",
    criteria: {
      minCgpa: null,
      branches: [],
      years: [],
      backlogRestriction: "Not specified",
    },
  },
  {
    id: "seed_tusk_research",
    companyId: "seed_tuskndot",
    role: "Product & Business Research Intern",
    openings: "",
    description: "Conduct consumer app, market, and commercial research at Tusk & Dot.",
    responsibilities: "Consumer app research, Market intelligence, Competitor analysis, Product documentation, Commercial research.",
    requiredSkills: "Consumer app research, Market intelligence, Competitor analysis, Product documentation, Commercial research",
    preferredSkills: "Communication and teamwork skills, Self-motivation and problem-solving",
    goodToHaveSkills: "",
    educationalQualifications: "Relevant degree or equivalent qualification. Freshers and students welcome.",
    eligibleCourses: "",
    duration: "6–12 months",
    startDate: "",
    deadline: "",
    workMode: "Remote",
    location: "Remote-first / As mutually agreed (Pune, Maharashtra)",
    stipendStatus: "Not confirmed",
    stipendAmount: "",
    stipendFrequency: "Not confirmed",
    fullTimeConversion: "Yes",
    benefits: "Mentorship, Real-world product experience, Internship completion certificate, Performance-based recommendation, Potential full-time opportunity",
    selectionProcess: "Stipend and terms communicated during selection.",
    interviewDetails: "",
    interviewRounds: "",
    documentsRequired: "CV / Resume",
    howToApply: "Apply via portal or contact hello@tuskndot.com as instructed.",
    externalLink: "mailto:hello@tuskndot.com",
    termsAndConditions: "Full-time conversion dependent on performance and business requirements.",
    policy: "flexible",
    status: "published",
    criteria: {
      minCgpa: null,
      branches: [],
      years: [],
      backlogRestriction: "Not specified",
    },
  },
  {
    id: "seed_tusk_design",
    companyId: "seed_tuskndot",
    role: "Product Design Intern (UX/UI)",
    openings: "",
    description: "Design mobile app interfaces, wireframes, prototypes, and design systems at Tusk & Dot.",
    responsibilities: "Figma, UX/UI design, Wireframes and prototypes, Design systems, Mobile app visual identity.",
    requiredSkills: "Figma, UX/UI design, Wireframes and prototypes, Design systems, Mobile app visual identity",
    preferredSkills: "Communication and teamwork skills, Self-motivation and problem-solving",
    goodToHaveSkills: "",
    educationalQualifications: "Relevant degree or equivalent qualification. Freshers and students welcome.",
    eligibleCourses: "",
    duration: "6–12 months",
    startDate: "",
    deadline: "",
    workMode: "Remote",
    location: "Remote-first / As mutually agreed (Pune, Maharashtra)",
    stipendStatus: "Not confirmed",
    stipendAmount: "",
    stipendFrequency: "Not confirmed",
    fullTimeConversion: "Yes",
    benefits: "Mentorship, Real-world product experience, Internship completion certificate, Performance-based recommendation, Potential full-time opportunity",
    selectionProcess: "Stipend and terms communicated during selection.",
    interviewDetails: "",
    interviewRounds: "",
    documentsRequired: "CV / Resume",
    howToApply: "Apply via portal or contact hello@tuskndot.com as instructed.",
    externalLink: "mailto:hello@tuskndot.com",
    termsAndConditions: "Full-time conversion dependent on performance and business requirements.",
    policy: "flexible",
    status: "published",
    criteria: {
      minCgpa: null,
      branches: [],
      years: [],
      backlogRestriction: "Not specified",
    },
  },
];

async function run() {
  for (const { id, ...c } of COMPANIES) {
    await query(
      `INSERT INTO companies
         (id, name, website, description, industry, location, contact_person, contact_email, contact_phone, archived)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO UPDATE
         SET name = EXCLUDED.name, website = EXCLUDED.website, description = EXCLUDED.description,
             industry = EXCLUDED.industry, location = EXCLUDED.location,
             contact_person = EXCLUDED.contact_person, contact_email = EXCLUDED.contact_email,
             contact_phone = EXCLUDED.contact_phone, archived = EXCLUDED.archived,
             updated_at = now()`,
      [id, c.name, c.website, c.description, c.industry, c.location, c.contactPerson, c.contactEmail, c.contactPhone, c.archived]
    );
    console.log(`Seeded company: ${c.name}`);
  }

  const compById = Object.fromEntries(COMPANIES.map((c) => [c.id, c]));
  for (const { id, ...o } of OPPORTUNITIES) {
    const c = compById[o.companyId] || {};
    const enriched = {
      opportunityType: "Internship",
      companyName: c.name || "",
      companyLocation: c.location || "",
      companyWebsite: c.website || "",
      companyIndustry: c.industry || "",
      companyDescription: c.description || "",
      companyContact: [c.contactPerson, c.contactEmail, c.contactPhone].filter(Boolean).join(" · "),
      ...o,
    };
    const { cols, vals } = oppColumns(enriched);
    const placeholders = cols.map((_, i) => `$${i + 3}`);
    const assignments = cols.map((col) => `${col} = EXCLUDED.${col}`);
    await query(
      `INSERT INTO opportunities (id, company_id, ${cols.join(", ")})
       VALUES ($1, $2, ${placeholders.join(", ")})
       ON CONFLICT (id) DO UPDATE SET ${assignments.join(", ")}, updated_at = now()`,
      [id, o.companyId, ...vals]
    );
    console.log(`Seeded opportunity: ${o.role}`);
  }

  console.log("Seeding complete.");
}

try {
  await run();
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await closePool();
}
