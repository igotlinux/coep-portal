"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Shell from "@/components/Shell";
import { DeadlineBadge, EligibilityBadge, PageSkeleton, formatDate, formatDateTime, stipendText } from "@/components/ui";
import { api, fetchBlobUrl, openFile } from "@/lib/api";
import { useAuth, useGuard } from "@/lib/auth-context";

export default function OpportunityDetail() {
  const ready = useGuard({ complete: true });
  const { id } = useParams();
  const { student } = useAuth();

  const [opp, setOpp] = useState(null);
  const [logoUrl, setLogoUrl] = useState(null);
  const [noticePreview, setNoticePreview] = useState(null);
  const [fetching, setFetching] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirmApply, setConfirmApply] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  useEffect(() => {
    if (!ready || !id) return;
    api(`/student/opportunities/${id}`)
      .then((data) => {
        setOpp(data);
        if (data.company?.hasLogo) {
          fetchBlobUrl(`/student/opportunities/${id}/logo`).then((u) => u && setLogoUrl(u));
        }
      })
      .catch((e) => setMsg({ type: "", text: e.message }))
      .finally(() => setFetching(false));
  }, [ready, id]);

  if (!ready || fetching) {
    return (
      <Shell>
        <PageSkeleton cards={3} />
      </Shell>
    );
  }
  if (!opp) {
    return (
      <Shell>
        <div className="alert">{msg.text || "Opportunity not found."}</div>
      </Shell>
    );
  }

  const c = opp.company || {};
  const cr = opp.criteria || {};
  const safeHref = (url, allowMailto = false) => {
    if (!url) return null;
    try {
      const p = new URL(url).protocol;
      return (allowMailto ? ["http:", "https:", "mailto:"] : ["http:", "https:"]).includes(p) ? url : null;
    } catch {
      return null;
    }
  };
  const safeWebsite = safeHref(c.website, false);
  const isMismatch = opp.eligibility?.label === "mismatch";
  const deadlinePassed = opp.deadline && new Date(`${opp.deadline}T23:59:59+05:30`) < new Date();
  const blockedByPolicy = opp.policy === "strict" && isMismatch;
  const isInterested = opp.applicationStatus && opp.applicationStatus !== "Not Interested";
  const isNotInterested = opp.applicationStatus === "Not Interested";

  async function submitApplication() {
    setBusy(true);
    setMsg({ type: "", text: "" });
    try {
      const res = await api(`/student/opportunities/${id}/apply`, { method: "POST" });
      setOpp({ ...opp, applicationStatus: res.status });
      setConfirmApply(false);
      setMsg({ type: "ok", text: "Marked as interested! A snapshot of your profile and CV has been saved for the Training & Placement Cell." });
    } catch (e) {
      setMsg({ type: "", text: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function markNotInterested() {
    setBusy(true);
    setMsg({ type: "", text: "" });
    try {
      const res = await api(`/student/opportunities/${id}/not-interested`, { method: "POST" });
      setOpp({ ...opp, applicationStatus: res.status });
      setConfirmApply(false);
      setMsg({ type: "info", text: "Marked as not interested." });
    } catch (e) {
      setMsg({ type: "", text: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function toggleNoticePreview() {
    if (noticePreview) {
      setNoticePreview(null);
      return;
    }
    const url = await fetchBlobUrl(`/student/opportunities/${id}/notice`);
    if (url) setNoticePreview(url);
  }

  return (
    <Shell>
      <div className="stack">
        <div className="row between">
          <Link href="/opportunities" className="small">
            ← Back to opportunities
          </Link>
          <div className="row">
            <span className={`badge ${opp.opportunityType === "Placement" ? "info" : ""}`}>
              {opp.opportunityType || "Internship"}
            </span>
            {isInterested && <span className="badge ok">Interested</span>}
            {isNotInterested && <span className="badge">Not interested</span>}
            <EligibilityBadge e={opp.eligibility} />
          </div>
        </div>

        <div className="card stack">
          <div className="row between">
            <div className="row">
              {logoUrl && <img src={logoUrl} alt={c.name} className="logo-box" />}
              <div>
                <h1>{opp.role}</h1>
                <p className="muted" style={{ margin: 0 }}>
                  {c.name}
                  {c.industry ? ` · ${c.industry}` : ""}
                  {opp.location ? ` · ${opp.location}` : c.location ? ` · ${c.location}` : ""}
                </p>
              </div>
            </div>
            <div className="row" style={{ gap: 8 }}>
              {opp.createdAt && <span className="small muted">Posted on {formatDateTime(opp.createdAt)}</span>}
              <DeadlineBadge deadline={opp.deadline} />
            </div>
          </div>

          {msg.text && <div className={`alert ${msg.type}`}>{msg.text}</div>}

          {isInterested ? (
            <div className="alert ok">
              You have marked yourself as interested in this {(opp.opportunityType || "Internship").toLowerCase()}.{" "}
              <Link href="/applications">View your interested roles →</Link>
            </div>
          ) : blockedByPolicy ? (
            <div className="alert">
              <strong>Strict eligibility policy:</strong> You cannot express interest because you do not meet the required{" "}
              {opp.eligibility.reasons.join(", ")} criteria.
            </div>
          ) : deadlinePassed ? (
            <div className="alert">The deadline for this {(opp.opportunityType || "Internship").toLowerCase()} has passed.</div>
          ) : (
            <div className="stack-sm">
              {isMismatch && (
                <div className="alert warn">
                  <strong>Criteria warning:</strong> Your profile does not match the specified{" "}
                  {opp.eligibility.reasons.join(", ")} criteria. You may still mark yourself interested, and your
                  mismatch will be visible to the Training &amp; Placement Cell.
                </div>
              )}
              {isNotInterested && !confirmApply && (
                <div className="alert info">
                  You marked this {(opp.opportunityType || "Internship").toLowerCase()} as <strong>Not Interested</strong>.
                </div>
              )}
              {!confirmApply ? (
                <div className="row">
                  <button className="btn" disabled={busy} onClick={() => setConfirmApply(true)}>
                    {isNotInterested
                      ? "Changed your mind? I'm Interested"
                      : `I'm Interested in this ${(opp.opportunityType || "Internship").toLowerCase()}`}
                  </button>
                  {!isNotInterested && (
                    <button
                      type="button"
                      className="btn secondary"
                      disabled={busy}
                      onClick={markNotInterested}
                    >
                      Not Interested
                    </button>
                  )}
                </div>
              ) : (
                <div className="card stack-sm" style={{ background: "#fafafa" }}>
                  <strong>Confirm your interest?</strong>
                  <p className="small muted" style={{ margin: 0 }}>
                    You are marking yourself as <strong>Interested</strong> in <strong>{opp.role}</strong> at{" "}
                    <strong>{c.name}</strong> with your current profile (MIS {student.mis}, {student.branch},{" "}
                    {student.year}, CGPA {student.cgpa}) and CV (v{student.cvVersion || 1}).{" "}
                    <strong>Once confirmed, this cannot be undone.</strong>
                  </p>
                  <div className="row">
                    <button className="btn" disabled={busy} onClick={submitApplication}>
                      {busy ? "Saving…" : "Yes, I'm Interested"}
                    </button>
                    <button
                      type="button"
                      className="btn secondary"
                      onClick={() => openFile("/student/files/cv")}
                    >
                      Preview my CV
                    </button>
                    <button type="button" className="btn quiet" onClick={() => setConfirmApply(false)}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid-2">
          <div className="card stack-sm">
            <h2>Role &amp; compensation</h2>
            <dl className="kv">
              <dt>Work mode</dt>
              <dd>{opp.workMode || "Not confirmed"}</dd>
              <dt>Work location</dt>
              <dd>{opp.location || c.location || "Not specified"}</dd>
              <dt>Duration</dt>
              <dd>{opp.duration || "Not specified"}</dd>
              <dt>Start date</dt>
              <dd>{opp.startDate || "Not specified"}</dd>
              <dt>Posted on</dt>
              <dd>{formatDateTime(opp.createdAt) || "—"}</dd>
              <dt>Application deadline</dt>
              <dd>
                <strong>{formatDate(opp.deadline) || "Not specified"}</strong>
              </dd>
              <dt>Openings</dt>
              <dd>{opp.openings || "Not specified"}</dd>
              <dt>Stipend</dt>
              <dd>{stipendText(opp)}</dd>
              <dt>Full-time conversion</dt>
              <dd>{opp.fullTimeConversion || "Not confirmed"}</dd>
            </dl>
          </div>

          <div className="card stack-sm">
            <h2>Eligibility criteria</h2>
            <dl className="kv">
              <dt>Minimum CGPA</dt>
              <dd>{cr.minCgpa != null ? `${cr.minCgpa}+` : "Not specified"}</dd>
              <dt>Eligible branches</dt>
              <dd>{cr.branches?.length ? cr.branches.join(", ") : "All branches / Not specified"}</dd>
              <dt>Eligible years</dt>
              <dd>{cr.years?.length ? cr.years.join(", ") : "All years / Not specified"}</dd>
              <dt>Backlog policy</dt>
              <dd>{cr.backlogRestriction || "Not specified"}</dd>
            </dl>
          </div>
        </div>

        {opp.description && (
          <div className="card stack">
            <h2>Role details</h2>
            <p className="pre small">{opp.description}</p>
          </div>
        )}

        <div className="card stack-sm">
          <h2>Company information &amp; documents</h2>
          {c.description && <p className="small pre">{c.description}</p>}
          <dl className="kv">
            {safeWebsite && (
              <>
                <dt>Website</dt>
                <dd>
                  <a href={safeWebsite} target="_blank" rel="noopener noreferrer">
                    {safeWebsite}
                  </a>
                </dd>
              </>
            )}
            {c.contactPerson && (
              <>
                <dt>Contact person</dt>
                <dd>{c.contactPerson}</dd>
              </>
            )}
            {c.contactEmail && (
              <>
                <dt>Contact email</dt>
                <dd>{c.contactEmail}</dd>
              </>
            )}
            {c.contactPhone && (
              <>
                <dt>Contact phone</dt>
                <dd>{c.contactPhone}</dd>
              </>
            )}
          </dl>

          <div className="row">
            {c.hasNotice && (
              <>
                <button className="btn secondary sm" onClick={toggleNoticePreview}>
                  {noticePreview ? "Hide notice preview" : "Preview company notice PDF"}
                </button>
                <button
                  className="btn secondary sm"
                  onClick={() => openFile(`/student/opportunities/${id}/notice`)}
                >
                  Open notice in new tab
                </button>
              </>
            )}
            {(c.attachments || []).map((att) => (
              <button
                key={att.id}
                className="btn secondary sm"
                onClick={() => openFile(`/student/opportunities/${id}/attachments/${att.id}`)}
              >
                {att.name || "Attachment"}
              </button>
            ))}
          </div>

          {noticePreview && (
            <iframe
              src={noticePreview}
              title="Company notice PDF"
              className="pdf-frame"
            />
          )}
        </div>
      </div>
    </Shell>
  );
}
