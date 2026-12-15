export function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </label>
  );
}

export const ELIGIBILITY = {
  eligible: { text: "Eligible", cls: "ok" },
  mismatch: { text: "Criteria mismatch", cls: "warn" },
  not_specified: { text: "Criteria not specified", cls: "" },
  pending: { text: "Eligibility pending", cls: "" },
};

const REASON = { branch: "branch", year: "year", cgpa: "CGPA", backlogs: "backlogs" };

export function EligibilityBadge({ e }) {
  const m = ELIGIBILITY[e?.label] || ELIGIBILITY.not_specified;
  const why = e?.reasons?.length ? ` (${e.reasons.map((r) => REASON[r] || r).join(", ")})` : "";
  return (
    <span className={`badge ${m.cls}`}>
      {m.text}
      {why}
    </span>
  );
}

export function stipendText(o) {
  if (o.stipendStatus === "Paid") {
    const amt = o.stipendAmount ? `₹${Number(o.stipendAmount).toLocaleString("en-IN")}` : "Paid";
    const freq =
      o.stipendFrequency && o.stipendFrequency !== "Not confirmed"
        ? ` / ${o.stipendFrequency.toLowerCase()}`
        : "";
    return `${amt}${freq}`;
  }
  return o.stipendStatus === "Unpaid" ? "Unpaid" : "Stipend not confirmed";
}

export function formatDate(value) {
  if (!value) return null;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(value))
    ? new Date(`${value}T00:00:00+05:30`)
    : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function daysLeft(deadline) {
  if (!deadline) return null;
  const d = Math.ceil((new Date(`${deadline}T23:59:59+05:30`) - new Date()) / 86400000);
  return d < 0 ? "Deadline passed" : d === 0 ? "Last day to apply" : `${d} day${d === 1 ? "" : "s"} left`;
}

export function DeadlineBadge({ deadline }) {
  if (!deadline) return null;
  const diff = Math.ceil((new Date(`${deadline}T23:59:59+05:30`) - new Date()) / 86400000);
  const cls = diff < 0 || diff <= 2 ? "bad" : diff <= 5 ? "warn" : "info";
  const label = daysLeft(deadline);
  return (
    <span className={`badge ${cls}`}>
      Deadline: {formatDate(deadline)} ({label})
    </span>
  );
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function Loading() {
  return (
    <div className="loading-center" role="status" aria-label="Loading">
      <span className="spinner" />
    </div>
  );
}

export function PageSkeleton({ cards = 3 }) {
  return (
    <div className="stack" aria-busy="true" aria-label="Loading content">
      <div className="stack-sm">
        <div className="skeleton skeleton-title" />
        <div className="skeleton skeleton-sub" />
      </div>
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="card stack-sm">
          <div className="skeleton skeleton-line" style={{ width: "55%" }} />
          <div className="skeleton skeleton-line" style={{ width: "35%" }} />
          <div className="skeleton skeleton-line" style={{ width: "75%" }} />
        </div>
      ))}
    </div>
  );
}
