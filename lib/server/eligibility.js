// Returns { label, reasons }.
// label: eligible | mismatch | not_specified | pending
export function checkEligibility(student, criteria) {
  const c = criteria || {};
  const hasCgpa = c.minCgpa !== null && c.minCgpa !== undefined;
  const hasBranch = Array.isArray(c.branches) && c.branches.length > 0;
  const hasYear = Array.isArray(c.years) && c.years.length > 0;
  const hasBacklogCheck = c.backlogRestriction && !["Not specified", "Any"].includes(c.backlogRestriction);

  if (!hasCgpa && !hasBranch && !hasYear && !hasBacklogCheck) {
    return { label: "not_specified", reasons: [] };
  }

  const reasons = [];
  let unknown = false;

  if (hasBranch) {
    if (!student.branch) unknown = true;
    else if (!c.branches.includes(student.branch)) reasons.push("branch");
  }
  if (hasYear) {
    if (!student.year) unknown = true;
    else if (!c.years.includes(student.year)) reasons.push("year");
  }
  if (hasCgpa) {
    if (typeof student.cgpa !== "number") unknown = true;
    else if (student.cgpa < c.minCgpa) reasons.push("cgpa");
  }
  if (hasBacklogCheck) {
    if (typeof student.activeBacklogs !== "number") {
      // Backlogs are optional on profile unless specified; treat unconfirmed as pending if no mismatch
      unknown = true;
    } else {
      if (c.backlogRestriction === "No active backlogs" && student.activeBacklogs > 0) reasons.push("backlogs");
      if (c.backlogRestriction === "Up to 1 backlog" && student.activeBacklogs > 1) reasons.push("backlogs");
      if (c.backlogRestriction === "Up to 2 backlogs" && student.activeBacklogs > 2) reasons.push("backlogs");
    }
  }

  if (reasons.length) return { label: "mismatch", reasons };
  if (unknown) return { label: "pending", reasons: [] };
  return { label: "eligible", reasons: [] };
}
