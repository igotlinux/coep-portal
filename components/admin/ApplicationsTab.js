"use client";

import { useEffect, useState } from "react";
import { api, BASE_PATH, copyText, openFile } from "@/lib/api";
import { EligibilityBadge } from "@/components/ui";

export default function ApplicationsTab({ opps, branches, years, onFlash }) {
  const [apps, setApps] = useState([]);
  const [shares, setShares] = useState([]);
  const [showShares, setShowShares] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(null);
  const [sharing, setSharing] = useState(false);
  const [waOpen, setWaOpen] = useState(false);
  const [waPhone, setWaPhone] = useState("");
  const [waMsg, setWaMsg] = useState("");
  const [f, setF] = useState({
    opportunityId: "",
    branch: "",
    year: "",
    eligibility: "",
  });

  const selectedOpp = opps.find((o) => o.id === f.opportunityId) || null;

  function query() {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(f)) if (v) p.set(k, v);
    return p.toString();
  }

  function load() {
    const qs = query();
    api(`/admin/applications${qs ? `?${qs}` : ""}`, { admin: true })
      .then(setApps)
      .catch((e) => onFlash({ type: "", text: e.message }));
  }

  function loadShares() {
    api("/admin/applications/share-csv", { admin: true })
      .then(setShares)
      .catch(() => {});
  }

  useEffect(() => {
    load();
  }, [f.opportunityId, f.branch, f.year, f.eligibility]);

  useEffect(() => {
    loadShares();
  }, []);

  useEffect(() => {
    setWaOpen(false);
  }, [f.opportunityId, f.branch, f.year, f.eligibility]);

  async function openWhatsAppComposer() {
    if (!selectedOpp) {
      onFlash({ type: "", text: "Select an opportunity first to send its applicant CSV on WhatsApp." });
      return;
    }
    if (apps.length === 0) {
      onFlash({ type: "", text: "No applications to share for this opportunity." });
      return;
    }
    setSharing(true);
    try {
      const res = await api("/admin/applications/share-csv", {
        method: "POST",
        body: f,
        admin: true,
      });
      setWaMsg(
        `Hello,\n\nPlease find the list of COEP CS Department students interested in *${selectedOpp.role}* at *${selectedOpp.companyName}* (${res.count} ${res.count === 1 ? "student" : "students"}).\n\nDownload CSV / Excel (valid for 7 days):\n${res.url}\n\nRegards,\nCOEP CS Department`
      );
      setWaOpen(true);
      loadShares();
    } catch (e) {
      onFlash({ type: "", text: e?.message || "Could not generate shareable CSV link." });
    } finally {
      setSharing(false);
    }
  }

  function sendCsvOnWhatsApp() {
    if (!selectedOpp || !waMsg.trim()) return;
    const phoneDigits = waPhone.replace(/\D/g, "");
    const waBase = phoneDigits ? `https://wa.me/${phoneDigits}` : "https://wa.me/";
    window.open(`${waBase}?text=${encodeURIComponent(waMsg.trim())}`, "_blank", "noopener,noreferrer");
  }

  async function copyWhatsAppMsg() {
    const ok = await copyText(waMsg.trim());
    onFlash(
      ok
        ? { type: "ok", text: "Copied message with CSV download link." }
        : { type: "", text: "Could not copy automatically. Long-press the message box to copy." }
    );
  }

  async function extendShare(token) {
    try {
      await api(`/admin/applications/share-csv/${token}`, { method: "PATCH", admin: true });
      onFlash({ type: "ok", text: "Extended CSV share link for 7 more days." });
      loadShares();
    } catch (e) {
      onFlash({ type: "", text: e.message });
    }
  }

  async function revokeShare(token) {
    try {
      await api(`/admin/applications/share-csv/${token}`, { method: "DELETE", admin: true });
      setConfirmRevoke(null);
      onFlash({ type: "ok", text: "Revoked shared CSV link. It can no longer be downloaded." });
      loadShares();
    } catch (e) {
      onFlash({ type: "", text: e.message });
    }
  }

  function shareLinkOnWhatsApp(sh) {
    const text = `Download COEP applications CSV (${sh.rowCount} students):\n${sh.url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  const activeShareCount = shares.filter((s) => !s.expired).length;

  return (
    <div className="stack">
      <div className="card stack-sm">
        <div className="grid-2">
          <select value={f.opportunityId} onChange={(e) => setF({ ...f, opportunityId: e.target.value })}>
            <option value="">All opportunities (company &amp; role)</option>
            {opps.map((o) => (
              <option key={o.id} value={o.id}>
                {o.companyName} — {o.role} ({o.opportunityType || "Internship"})
              </option>
            ))}
          </select>
          <div className="grid-3">
            <select value={f.branch} onChange={(e) => setF({ ...f, branch: e.target.value })}>
              <option value="">All branches</option>
              {branches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <select value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })}>
              <option value="">All years</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <select value={f.eligibility} onChange={(e) => setF({ ...f, eligibility: e.target.value })}>
              <option value="">All eligibility</option>
              <option value="eligible">Eligible</option>
              <option value="mismatch">Criteria mismatch</option>
              <option value="not_specified">Criteria not specified</option>
              <option value="pending">Eligibility pending</option>
            </select>
          </div>
        </div>

        <div className="row between">
          <span className="small muted">{apps.length} application(s)</span>
          <div className="action-bar">
            {f.opportunityId && (
              <>
                <a href={`${BASE_PATH}/api/admin/applications/cv.zip?opportunityId=${f.opportunityId}`} className="btn secondary sm">
                  CVs (ZIP)
                </a>
                <button
                  type="button"
                  className="btn secondary sm"
                  disabled={sharing || apps.length === 0}
                  onClick={openWhatsAppComposer}
                >
                  {sharing ? "Creating link…" : "Send CSV on WhatsApp"}
                </button>
              </>
            )}
            <a href={`${BASE_PATH}/api/admin/applications/export.csv?${query()}`} className="btn sm">
              Export CSV
            </a>
            <button
              type="button"
              className="btn quiet sm"
              onClick={() => setShowShares((v) => !v)}
            >
              Shared links ({activeShareCount})
            </button>
          </div>
        </div>

        {!f.opportunityId && (
          <div className="small muted">Select a company / opportunity above to download CVs (ZIP) or send its CSV on WhatsApp.</div>
        )}

        {waOpen && selectedOpp && (
          <div className="card stack-sm" style={{ background: "#fafafa", marginTop: 4 }}>
            <div className="row between">
              <strong>
                Send CSV on WhatsApp — {selectedOpp.companyName} ({selectedOpp.role})
              </strong>
              <button type="button" className="btn quiet sm" onClick={() => setWaOpen(false)}>
                Cancel
              </button>
            </div>
            <label className="field">
              <span className="small muted">Recipient WhatsApp number (optional — leave blank to pick a chat/group)</span>
              <input
                type="tel"
                value={waPhone}
                onChange={(e) => setWaPhone(e.target.value)}
                placeholder="e.g. 919876543210"
              />
            </label>
            <label className="field">
              <span className="small muted">WhatsApp message (includes 1-click CSV download link, valid 7 days)</span>
              <textarea rows={6} value={waMsg} onChange={(e) => setWaMsg(e.target.value)} />
            </label>
            <div className="row between">
              <span className="small muted">
                Recipient taps the link in WhatsApp to download the .csv directly (works on phone &amp; desktop).
              </span>
              <div className="action-bar">
                <button type="button" className="btn secondary sm" onClick={copyWhatsAppMsg}>
                  Copy message
                </button>
                <button type="button" className="btn sm" onClick={sendCsvOnWhatsApp}>
                  Open WhatsApp
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showShares && (
        <div className="card stack-sm">
          <div className="row between">
            <div>
              <strong>Manage Shared CSV Links ({shares.length})</strong>
              <div className="small muted">Revoke any link immediately to stop further downloads, or extend it by 7 days.</div>
            </div>
            <button type="button" className="btn quiet sm" onClick={() => setShowShares(false)}>
              Hide
            </button>
          </div>
          {shares.length === 0 ? (
            <div className="small muted">No shared CSV links created yet.</div>
          ) : (
            <div className="mobile-cards">
              {shares.map((sh) => (
                <div
                  key={sh.token}
                  className="card stack-sm"
                  style={{ background: "#fafafa", padding: 12 }}
                >
                  <div className="row between" style={{ alignItems: "flex-start" }}>
                    <div>
                      <strong>{sh.filename}</strong>
                      <div className="small muted">
                        {sh.rowCount} {sh.rowCount === 1 ? "student" : "students"} · Created{" "}
                        {new Date(sh.createdAt).toLocaleDateString("en-IN")} ·{" "}
                        {sh.expired
                          ? "Expired"
                          : `Expires ${new Date(sh.expiresAt).toLocaleDateString("en-IN")}`}
                      </div>
                    </div>
                    <span className={`badge ${sh.expired ? "bad" : "ok"}`}>
                      {sh.expired ? "Expired" : "Active"}
                    </span>
                  </div>
                  <div className="action-bar">
                    {!sh.expired && (
                      <>
                        <button
                          type="button"
                          className="btn secondary sm"
                          onClick={async () => {
                            const ok = await copyText(sh.url);
                            onFlash(
                              ok
                                ? { type: "ok", text: "Copied CSV download link." }
                                : { type: "", text: "Could not copy link automatically." }
                            );
                          }}
                        >
                          Copy link
                        </button>
                        <button
                          type="button"
                          className="btn secondary sm"
                          onClick={() => shareLinkOnWhatsApp(sh)}
                        >
                          WhatsApp
                        </button>
                        <a href={sh.url} className="btn secondary sm">
                          Download
                        </a>
                      </>
                    )}
                    <button
                      type="button"
                      className="btn secondary sm"
                      onClick={() => extendShare(sh.token)}
                    >
                      +7 days
                    </button>
                    {confirmRevoke === sh.token ? (
                      <>
                        <button
                          type="button"
                          className="btn danger sm"
                          onClick={() => revokeShare(sh.token)}
                        >
                          Confirm revoke
                        </button>
                        <button
                          type="button"
                          className="btn quiet sm"
                          onClick={() => setConfirmRevoke(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn danger sm"
                        onClick={() => setConfirmRevoke(sh.token)}
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="table-wrap desktop-only">
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Academic</th>
              <th>Opportunity</th>
              <th>Eligibility</th>
              <th>Applied On</th>
              <th>CV</th>
            </tr>
          </thead>
          <tbody>
            {apps.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">
                  No applications match your filters.
                </td>
              </tr>
            ) : (
              apps.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div>
                      <strong>{a.student.fullName}</strong> ({a.student.mis})
                    </div>
                    <div className="small muted">{a.student.email}</div>
                  </td>
                  <td className="small">
                    <div>{a.student.branch}</div>
                    <div className="muted">
                      {a.student.year} · CGPA {a.student.cgpa}
                    </div>
                  </td>
                  <td className="small">
                    <div>
                      <strong>{a.role}</strong>{" "}
                      <span className="badge">{a.opportunityType || "Internship"}</span>
                    </div>
                    <div className="muted">{a.companyName}</div>
                  </td>
                  <td>
                    <EligibilityBadge e={a.eligibility} />
                  </td>
                  <td className="small muted">{new Date(a.createdAt).toLocaleDateString("en-IN")}</td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      <button
                        className="btn secondary sm"
                        onClick={() => openFile(`/admin/applications/${a.id}/cv`, { admin: true })}
                      >
                        View CV
                      </button>
                      {a.cvUrl && (
                        <button
                          className="btn quiet sm"
                          onClick={async () => {
                            const ok = await copyText(a.cvUrl);
                            onFlash(
                              ok
                                ? { type: "ok", text: "Copied shareable CV link." }
                                : { type: "", text: "Could not copy CV link automatically." }
                            );
                          }}
                        >
                          Copy link
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mobile-only mobile-cards">
        {apps.length === 0 ? (
          <div className="card muted">No applications match your filters.</div>
        ) : (
          apps.map((a) => (
            <div key={a.id} className="card stack-sm">
              <div className="row between" style={{ alignItems: "flex-start" }}>
                <div>
                  <strong>{a.student.fullName}</strong>
                  <div className="small muted">MIS {a.student.mis}</div>
                  <div className="small muted">{a.student.email}</div>
                </div>
                <EligibilityBadge e={a.eligibility} />
              </div>
              <div className="small">
                <strong>{a.role}</strong> · {a.companyName}{" "}
                <span className="badge">{a.opportunityType || "Internship"}</span>
              </div>
              <div className="small muted">
                {a.student.branch} · {a.student.year} · CGPA {a.student.cgpa} · Applied{" "}
                {new Date(a.createdAt).toLocaleDateString("en-IN")}
              </div>
              <div className="mobile-card-actions">
                <button
                  className="btn secondary sm"
                  onClick={() => openFile(`/admin/applications/${a.id}/cv`, { admin: true })}
                >
                  View CV
                </button>
                {a.cvUrl && (
                  <button
                    className="btn sm"
                    onClick={async () => {
                      const ok = await copyText(a.cvUrl);
                      onFlash(
                        ok
                          ? { type: "ok", text: "Copied shareable CV link." }
                          : { type: "", text: "Could not copy CV link automatically." }
                      );
                    }}
                  >
                    Copy CV link
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
