"use client";

import { useState } from "react";
import { api, BASE_PATH, copyText, openFile } from "@/lib/api";
import { Field, stipendText } from "@/components/ui";

const EMPTY_OPP = {
  id: null,
  opportunityType: "Internship",
  companyName: "",
  companyLocation: "",
  companyWebsite: "",
  companyIndustry: "",
  companyDescription: "",
  companyContact: "",
  hasNotice: false,
  role: "",
  openings: "",
  description: "",
  duration: "",
  startDate: "",
  deadline: "",
  workMode: "Not confirmed",
  location: "",
  stipendStatus: "Not confirmed",
  stipendAmount: "",
  stipendFrequency: "Monthly",
  fullTimeConversion: "Not confirmed",
  policy: "flexible",
  status: "published",
  minCgpa: "",
  backlogRestriction: "Not specified",
  branches: [],
  years: [],
};

export default function OpportunitiesTab({ opps, branches, years, backlogPolicies, onReload, onFlash }) {
  const [form, setForm] = useState(null);
  const [noticeFile, setNoticeFile] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function editOpp(o) {
    setNoticeFile(null);
    setForm({
      ...EMPTY_OPP,
      ...o,
      minCgpa: o.criteria?.minCgpa ?? "",
      backlogRestriction: o.criteria?.backlogRestriction || "Not specified",
      branches: o.criteria?.branches || [],
      years: o.criteria?.years || [],
    });
  }

  function toggleItem(field, val) {
    const cur = form[field] || [];
    setForm({
      ...form,
      [field]: cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val],
    });
  }

  async function uploadNoticePdf(oppId, file) {
    const fd = new FormData();
    fd.append("file", file);
    await api(`/admin/opportunities/${oppId}/notice`, { method: "POST", form: fd, admin: true });
  }

  async function removeNoticePdf(oppId) {
    try {
      await api(`/admin/opportunities/${oppId}/notice`, { method: "DELETE", admin: true });
      setForm((prev) => (prev ? { ...prev, hasNotice: false } : prev));
      onFlash({ type: "ok", text: "Notice PDF removed." });
      await onReload();
    } catch (e) {
      onFlash({ type: "", text: e.message });
    }
  }

  async function deleteOpp(o) {
    setBusy(true);
    try {
      await api(`/admin/opportunities/${o.id}`, { method: "DELETE", admin: true });
      setConfirmDeleteId(null);
      if (form?.id === o.id) setForm(null);
      onFlash({ type: "ok", text: `Deleted "${o.companyName} — ${o.role}". Interested students will see it marked as deleted.` });
      await onReload();
    } catch (e) {
      onFlash({ type: "", text: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function save(ev) {
    ev.preventDefault();
    setBusy(true);
    try {
      let oppId = form.id;
      if (oppId) {
        await api(`/admin/opportunities/${oppId}`, { method: "PUT", body: form, admin: true });
      } else {
        const res = await api("/admin/opportunities", { method: "POST", body: form, admin: true });
        oppId = res.id;
      }

      if (noticeFile && oppId) {
        await uploadNoticePdf(oppId, noticeFile);
      }

      onFlash({
        type: "ok",
        text: form.id ? "Opportunity updated." : "Opportunity created and published.",
      });
      setForm(null);
      setNoticeFile(null);
      await onReload();
    } catch (e) {
      onFlash({ type: "", text: e.message });
    } finally {
      setBusy(false);
    }
  }

  function formatPost(o) {
    const cr = o.criteria || {};
    const eligParts = [
      cr.branches?.length ? cr.branches.join(", ") : "All branches",
      cr.years?.length ? cr.years.join(", ") : "All years",
      cr.minCgpa != null ? `CGPA ${cr.minCgpa}+` : null,
    ].filter(Boolean);
    const url = `${window.location.origin}${BASE_PATH}/opportunities/${o.id}`;
    return [
      `*New Internship Opportunity — COEP CS Department*`,
      "",
      `Company: ${o.companyName}`,
      `Role: ${o.role}`,
      `Compensation: ${stipendText(o)}`,
      `Eligibility: ${eligParts.join(" | ")}`,
      `Deadline: ${o.deadline || "Check portal"}`,
      "",
      `View details & apply:`,
      url,
    ].join("\n");
  }

  async function copyPost(o) {
    const ok = await copyText(formatPost(o));
    onFlash(
      ok
        ? { type: "ok", text: `Copied WhatsApp / Telegram post for ${o.companyName} — ${o.role}.` }
        : { type: "", text: "Could not copy automatically. Use the WhatsApp button instead." }
    );
  }

  function sendPostOnWhatsApp(o) {
    const url = `https://wa.me/?text=${encodeURIComponent(formatPost(o))}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="stack">
      <div className="row between">
        <h2>Opportunities ({opps.length})</h2>
        {!form && (
          <button
            className="btn"
            onClick={() => {
              setNoticeFile(null);
              setForm({ ...EMPTY_OPP });
            }}
          >
            + Add opportunity
          </button>
        )}
      </div>

      {form && (
        <form className="card stack" onSubmit={save}>
          <div className="row between">
            <h3>{form.id ? `Edit ${form.companyName} — ${form.role}` : "New internship opportunity"}</h3>
            <button
              type="button"
              className="btn quiet sm"
              onClick={() => {
                setForm(null);
                setNoticeFile(null);
              }}
            >
              Cancel
            </button>
          </div>

          <div className="grid-2">
            <Field label="Company name *">
              <input value={form.companyName} onChange={set("companyName")} placeholder="e.g. Redefined Pvt. Ltd." required />
            </Field>
            <Field label="Role / Job Title *">
              <input value={form.role} onChange={set("role")} placeholder="e.g. Software Development Intern" required />
            </Field>
            <Field label="Publication status">
              <select value={form.status} onChange={set("status")}>
                <option value="published">Published (visible to students)</option>
                <option value="draft">Draft (hidden)</option>
                <option value="archived">Archived</option>
              </select>
            </Field>
          </div>

          <div className="card stack-sm" style={{ background: "#fafafa" }}>
            <div className="row between">
              <strong>Company details &amp; notice PDF (optional)</strong>
              {form.hasNotice && form.id && (
                <div className="row" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className="btn secondary sm"
                    onClick={() => openFile(`/admin/opportunities/${form.id}/notice`, { admin: true })}
                  >
                    View current PDF
                  </button>
                  <button type="button" className="btn danger sm" onClick={() => removeNoticePdf(form.id)}>
                    Remove PDF
                  </button>
                </div>
              )}
            </div>
            <Field
              label="Upload company / JD notice PDF (optional)"
              hint="If all company & role details are in a PDF, just upload it here — no separate company entry needed."
            >
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setNoticeFile(e.target.files?.[0] || null)}
              />
            </Field>
            <div className="grid-2">
              <Field label="Company location (optional)">
                <input value={form.companyLocation} onChange={set("companyLocation")} placeholder="Pune, Maharashtra" />
              </Field>
              <Field label="Company website (optional)">
                <input value={form.companyWebsite} onChange={set("companyWebsite")} placeholder="https://example.com" />
              </Field>
              <Field label="Industry (optional)">
                <input value={form.companyIndustry} onChange={set("companyIndustry")} placeholder="IT, Core, FinTech…" />
              </Field>
              <Field label="HR / contact info (optional)">
                <input value={form.companyContact} onChange={set("companyContact")} placeholder="Name / email / phone" />
              </Field>
            </div>
            <Field label="About company (optional)">
              <textarea value={form.companyDescription} onChange={set("companyDescription")} />
            </Field>
          </div>

          <div className="grid-2">
            <Field label="Number of openings">
              <input value={form.openings} onChange={set("openings")} placeholder="e.g. 3 or Not specified" />
            </Field>
            <Field label="Duration">
              <input value={form.duration} onChange={set("duration")} placeholder="e.g. 6 months (or Full-time)" />
            </Field>
            <Field label="Start date / joining">
              <input value={form.startDate} onChange={set("startDate")} placeholder="e.g. ASAP or July 2026" />
            </Field>
            <Field label="Application deadline *">
              <input type="date" value={form.deadline || ""} onChange={set("deadline")} required />
            </Field>
            <Field label="Work mode">
              <select value={form.workMode} onChange={set("workMode")}>
                {["On-site", "Remote", "Hybrid", "Not confirmed"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <Field label="Work location">
              <input value={form.location} onChange={set("location")} placeholder="City / office location" />
            </Field>
          </div>

          <div className="grid-3">
            <Field label={form.opportunityType === "Placement" ? "Compensation / CTC status" : "Stipend status"}>
              <select value={form.stipendStatus} onChange={set("stipendStatus")}>
                {["Paid", "Unpaid", "Not confirmed"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <Field label={form.opportunityType === "Placement" ? "CTC / Salary (₹)" : "Stipend amount (₹)"}>
              <input
                value={form.stipendAmount}
                onChange={set("stipendAmount")}
                disabled={form.stipendStatus !== "Paid"}
                placeholder={form.opportunityType === "Placement" ? "e.g. 1200000" : "e.g. 30000"}
              />
            </Field>
            <Field label="Payment frequency">
              <select
                value={form.stipendFrequency}
                onChange={set("stipendFrequency")}
                disabled={form.stipendStatus !== "Paid"}
              >
                {["Monthly", "Weekly", "One-time", "Not confirmed"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
          </div>

          {form.opportunityType === "Internship" && (
            <Field label="Full-time conversion possibility">
              <select value={form.fullTimeConversion} onChange={set("fullTimeConversion")}>
                {["Yes", "No", "Not confirmed"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
          )}

          <Field label="Role description">
            <textarea value={form.description} onChange={set("description")} />
          </Field>

          <div className="stack-sm" style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
            <h3>Eligibility configuration</h3>
            <div className="grid-2">
              <Field label="Minimum CGPA (optional)">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={form.minCgpa}
                  onChange={set("minCgpa")}
                  placeholder="Leave blank if unspecified"
                />
              </Field>
              <Field label="Backlog restriction">
                <select value={form.backlogRestriction} onChange={set("backlogRestriction")}>
                  {backlogPolicies.map((bp) => (
                    <option key={bp} value={bp}>
                      {bp}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Eligible branches" hint="Leave all unselected to allow all branches.">
              <div className="row" style={{ marginBottom: 6 }}>
                <button
                  type="button"
                  className="btn secondary sm"
                  onClick={() => setForm({ ...form, branches: [...branches] })}
                >
                  Select all
                </button>
                <button type="button" className="btn quiet sm" onClick={() => setForm({ ...form, branches: [] })}>
                  Clear all
                </button>
              </div>
              <div className="checks">
                {branches.map((b) => (
                  <label key={b}>
                    <input
                      type="checkbox"
                      checked={form.branches.includes(b)}
                      onChange={() => toggleItem("branches", b)}
                    />
                    {b}
                  </label>
                ))}
              </div>
            </Field>

            <Field label="Eligible years" hint="Leave all unselected to allow all years.">
              <div className="checks">
                {years.map((y) => (
                  <label key={y}>
                    <input
                      type="checkbox"
                      checked={form.years.includes(y)}
                      onChange={() => toggleItem("years", y)}
                    />
                    {y}
                  </label>
                ))}
              </div>
            </Field>
          </div>

          <div className="row">
            <button className="btn" disabled={busy}>
              {busy ? "Saving…" : form.id ? "Save opportunity" : "Publish opportunity"}
            </button>
          </div>
        </form>
      )}

      <div className="table-wrap desktop-only">
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Company &amp; Role</th>
              <th>Compensation</th>
              <th>Deadline</th>
              <th>PDF</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {opps.map((o) => (
              <tr key={o.id}>
                <td>
                  <span className={`badge ${o.opportunityType === "Placement" ? "info" : ""}`}>
                    {o.opportunityType || "Internship"}
                  </span>
                </td>
                <td>
                  <strong>{o.role}</strong>
                  <div className="small muted">{o.companyName}</div>
                </td>
                <td className="small">{stipendText(o)}</td>
                <td className="small">{o.deadline || "—"}</td>
                <td className="small">
                  {o.hasNotice ? (
                    <button
                      className="btn secondary sm"
                      onClick={() => openFile(`/admin/opportunities/${o.id}/notice`, { admin: true })}
                    >
                      PDF
                    </button>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td>
                  <span className={`badge ${o.status === "published" ? "ok" : ""}`}>{o.status}</span>
                </td>
                <td>
                  <div className="row" style={{ gap: 6 }}>
                    {confirmDeleteId === o.id ? (
                      <>
                        <button className="btn danger sm" disabled={busy} onClick={() => deleteOpp(o)}>
                          Confirm delete
                        </button>
                        <button className="btn quiet sm" onClick={() => setConfirmDeleteId(null)}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button className="btn secondary sm" onClick={() => editOpp(o)}>
                          Edit
                        </button>
                        {o.status === "published" && (
                          <>
                            <button className="btn secondary sm" onClick={() => copyPost(o)}>
                              Copy post
                            </button>
                            <button className="btn secondary sm" onClick={() => sendPostOnWhatsApp(o)}>
                              WhatsApp
                            </button>
                          </>
                        )}
                        <button className="btn danger sm" onClick={() => setConfirmDeleteId(o.id)}>
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mobile-only mobile-cards">
        {opps.length === 0 ? (
          <div className="card muted">No opportunities created yet.</div>
        ) : (
          opps.map((o) => (
            <div key={o.id} className="card stack-sm">
              <div className="row between" style={{ alignItems: "flex-start" }}>
                <div>
                  <strong>{o.role}</strong>
                  <div className="small muted">{o.companyName}</div>
                </div>
                <div className="row" style={{ gap: 4 }}>
                  <span className={`badge ${o.opportunityType === "Placement" ? "info" : ""}`}>
                    {o.opportunityType || "Internship"}
                  </span>
                  <span className={`badge ${o.status === "published" ? "ok" : ""}`}>{o.status}</span>
                </div>
              </div>
              <div className="small muted">
                {stipendText(o)} · Deadline: {o.deadline || "—"}
              </div>
              <div className="mobile-card-actions">
                {confirmDeleteId === o.id ? (
                  <>
                    <button className="btn danger sm" disabled={busy} onClick={() => deleteOpp(o)}>
                      Confirm delete
                    </button>
                    <button className="btn quiet sm" onClick={() => setConfirmDeleteId(null)}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button className="btn secondary sm" onClick={() => editOpp(o)}>
                      Edit
                    </button>
                    {o.hasNotice && (
                      <button
                        className="btn secondary sm"
                        onClick={() => openFile(`/admin/opportunities/${o.id}/notice`, { admin: true })}
                      >
                        Notice PDF
                      </button>
                    )}
                    {o.status === "published" && (
                      <>
                        <button className="btn secondary sm" onClick={() => copyPost(o)}>
                          Copy post
                        </button>
                        <button className="btn sm" onClick={() => sendPostOnWhatsApp(o)}>
                          WhatsApp
                        </button>
                      </>
                    )}
                    <button className="btn danger sm" onClick={() => setConfirmDeleteId(o.id)}>
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
