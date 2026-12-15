export const ALLOWED_DOMAIN = "coeptech.ac.in";

export function isCoepEmail(email) {
  return /^[a-zA-Z0-9._%+-]+@coeptech\.ac\.in$/i.test(String(email || "").trim());
}

export const BRANCHES = [
  "Computer Science (CS)",
  "Robotics and AI",
];

export const YEARS = ["First Year", "Second Year", "Third Year", "Final Year"];

export const WORK_MODES = ["On-site", "Remote", "Hybrid", "Not confirmed"];
export const STIPEND_STATUS = ["Paid", "Unpaid", "Not confirmed"];
export const FREQUENCY = ["Monthly", "Weekly", "One-time", "Not confirmed"];
export const FULL_TIME = ["Yes", "No", "Not confirmed"];
export const POLICIES = ["flexible", "strict"];
export const OPP_STATUS = ["draft", "published", "archived"];
export const OPP_TYPES = ["Internship"];
export const BACKLOG_POLICIES = ["Not specified", "No active backlogs", "Up to 1 backlog", "Up to 2 backlogs", "Any"];
