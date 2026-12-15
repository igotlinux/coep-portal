"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Shell from "@/components/Shell";
import { EligibilityBadge, PageSkeleton } from "@/components/ui";
import { api } from "@/lib/api";
import { useGuard } from "@/lib/auth-context";

export default function Applications() {
  const ready = useGuard({ complete: true });
  const [apps, setApps] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!ready) return;
    api("/student/applications")
      .then(setApps)
      .catch((e) => setLoadError(e.message || "Failed to load applications."))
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

  return (
    <Shell>
      <div className="stack">
        <div className="row between">
          <div>
            <h1>Interested roles</h1>
            <p className="muted">Opportunities you have marked yourself interested in.</p>
          </div>
          <Link href="/opportunities" className="btn secondary">
            Browse opportunities
          </Link>
        </div>

        {apps.length === 0 ? (
          <div className="card muted">
            You have not marked yourself interested in any opportunities yet.{" "}
            <Link href="/opportunities">Explore opportunities →</Link>
          </div>
        ) : (
          <div className="stack">
            {apps.map((a) => (
              <div key={a.id} className="card stack-sm">
                <div className="row between">
                  <div>
                    {a.opportunityDeleted ? (
                      <h3 style={{ margin: 0 }}>{a.role}</h3>
                    ) : (
                      <Link href={`/opportunities/${a.opportunityId}`}>
                        <h3>{a.role}</h3>
                      </Link>
                    )}
                    <p className="muted small" style={{ margin: 0 }}>
                      {a.companyName} · Marked interested on {new Date(a.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <div className="row">
                    {a.opportunityDeleted ? (
                      <span className="badge bad">Deleted</span>
                    ) : (
                      <>
                        <EligibilityBadge e={a.eligibility} />
                        <span className="badge ok">Interested</span>
                      </>
                    )}
                  </div>
                </div>
                {a.opportunityDeleted && (
                  <div className="alert" style={{ padding: "8px 10px", fontSize: 13 }}>
                    This internship opportunity has been deleted by the CS Department.
                  </div>
                )}
                <div className="small muted">
                  Submitted snapshot: CGPA {a.snapshot?.cgpa} · {a.snapshot?.branch} · {a.snapshot?.year} · CV v
                  {a.snapshot?.cvVersion || 1}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
