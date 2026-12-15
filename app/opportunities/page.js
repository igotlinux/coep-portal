"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Shell from "@/components/Shell";
import { DeadlineBadge, EligibilityBadge, PageSkeleton, formatDate, stipendText } from "@/components/ui";
import { api } from "@/lib/api";
import { useGuard } from "@/lib/auth-context";

export default function Opportunities() {
  const ready = useGuard({ complete: true });
  const [opps, setOpps] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [eligFilter, setEligFilter] = useState("");
  const [modeFilter, setModeFilter] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!ready) return;
    api("/student/opportunities")
      .then(setOpps)
      .catch((e) => setLoadError(e.message || "Failed to load opportunities."))
      .finally(() => setFetching(false));
  }, [ready]);

  if (!ready || fetching) {
    return (
      <Shell>
        <PageSkeleton cards={4} />
      </Shell>
    );
  }
  if (loadError) {
    return (
      <Shell>
        <div className="alert">{loadError}</div>
      </Shell>
    );
  }

  const query = q.trim().toLowerCase();
  const filtered = opps.filter((o) => {
    const matchText =
      !query ||
      [o.role, o.company?.name, o.location, o.requiredSkills, o.description]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(query));
    const matchType = !typeFilter || (o.opportunityType || "Internship") === typeFilter;
    const matchElig = !eligFilter || o.eligibility?.label === eligFilter;
    const matchMode = !modeFilter || o.workMode === modeFilter;
    return matchText && matchType && matchElig && matchMode;
  });

  return (
    <Shell>
      <div className="stack">
        <div>
          <h1>CS Department internships</h1>
          <p className="muted">
            All published internships for CS &amp; Robotics and AI are visible here. Your eligibility is checked
            automatically against each role’s criteria.
          </p>
        </div>

        <div className="card grid-2">
          <input
            placeholder="Search role or company…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="grid-2">
            <select value={eligFilter} onChange={(e) => setEligFilter(e.target.value)}>
              <option value="">All eligibility</option>
              <option value="eligible">Eligible</option>
              <option value="mismatch">Criteria mismatch</option>
              <option value="not_specified">Criteria not specified</option>
              <option value="pending">Eligibility pending</option>
            </select>
            <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)}>
              <option value="">All work modes</option>
              <option value="On-site">On-site</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Not confirmed">Not confirmed</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="card muted">No opportunities match your filters.</div>
        ) : (
          <div className="stack">
            {filtered.map((o) => (
              <Link key={o.id} href={`/opportunities/${o.id}`} className="card link">
                <div className="row between" style={{ alignItems: "flex-start" }}>
                  <div className="stack-sm" style={{ gap: 4 }}>
                    <div>
                      <h3>{o.role}</h3>
                      <p className="muted small" style={{ marginBottom: 4 }}>
                        {o.company?.name}
                        {o.location ? ` · ${o.location}` : o.company?.location ? ` · ${o.company.location}` : ""}
                      </p>
                    </div>
                    <div className="row small muted">
                      <span>{stipendText(o)}</span>
                      {o.duration && <span>· {o.duration}</span>}
                      {o.workMode && <span>· {o.workMode}</span>}
                      {o.openings && <span>· Openings: {o.openings}</span>}
                    </div>
                    <div className="row small" style={{ gap: 8 }}>
                      {o.createdAt && <span className="muted">Posted {formatDate(o.createdAt)}</span>}
                      <DeadlineBadge deadline={o.deadline} />
                    </div>
                  </div>
                  <div className="row">
                    <span className={`badge ${o.opportunityType === "Placement" ? "info" : ""}`}>
                      {o.opportunityType || "Internship"}
                    </span>
                    {o.applicationStatus === "Applied" && <span className="badge ok">Interested</span>}
                    {o.applicationStatus === "Not Interested" && <span className="badge">Not interested</span>}
                    <EligibilityBadge e={o.eligibility} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
