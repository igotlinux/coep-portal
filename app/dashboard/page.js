"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Shell from "@/components/Shell";
import { DeadlineBadge, EligibilityBadge, PageSkeleton, formatDate, greeting, stipendText } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth, useGuard } from "@/lib/auth-context";

export default function Dashboard() {
  const ready = useGuard({ complete: true });
  const { student } = useAuth();
  const [opps, setOpps] = useState([]);
  const [apps, setApps] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!ready) return;
    Promise.all([api("/student/opportunities"), api("/student/applications"), api("/student/announcements")])
      .then(([o, a, ann]) => {
        setOpps(o);
        setApps(a);
        setAnnouncements(ann);
      })
      .catch((e) => setLoadError(e.message || "Failed to load dashboard."))
      .finally(() => setFetching(false));
  }, [ready]);

  if (!ready || fetching) {
    return (
      <Shell>
        <PageSkeleton cards={3} />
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

  const activeApps = apps.filter((a) => a.status !== "Withdrawn");

  return (
    <Shell>
      <div className="stack">
        <div className="row between">
          <div>
            <h1>
              {greeting()}, {student.firstName || student.fullName.split(" ")[0]}
            </h1>
            <p className="muted">
              COEP CS Department Internship Portal · {student.branch} · {student.year} · CGPA {student.cgpa}
            </p>
          </div>
          <Link href="/opportunities" className="btn">
            Browse all opportunities
          </Link>
        </div>

        <div className="stats-grid">
          <div className="card">
            <div className="muted small">Available</div>
            <div className="stat">{opps.length}</div>
          </div>
          <div className="card">
            <div className="muted small">Eligible</div>
            <div className="stat">{opps.filter((o) => o.eligibility?.label === "eligible").length}</div>
          </div>
          <div className="card">
            <div className="muted small">Interested</div>
            <div className="stat">{activeApps.length}</div>
          </div>
        </div>

        {announcements.length > 0 && (
          <div className="card stack-sm">
            <h2>CS Department announcements</h2>
            {announcements.map((a) => (
              <div key={a.id} className="alert info">
                <strong>{a.title}</strong> — {a.message}
              </div>
            ))}
          </div>
        )}

        <div>
          <div className="row between" style={{ marginBottom: 12 }}>
            <h2 style={{ margin: 0 }}>Latest opportunities</h2>
            <Link href="/opportunities" className="small">
              View all →
            </Link>
          </div>
          {opps.length === 0 ? (
            <div className="card muted">No internships have been published yet.</div>
          ) : (
            <div className="stack">
              {opps.slice(0, 6).map((o) => (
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
                        {o.workMode && o.workMode !== "Not confirmed" && <span>· {o.workMode}</span>}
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
      </div>
    </Shell>
  );
}
