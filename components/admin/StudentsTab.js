"use client";

import { useEffect, useState } from "react";
import { api, BASE_PATH, openFile } from "@/lib/api";

export default function StudentsTab({ branches, years, onFlash }) {
  const [students, setStudents] = useState([]);
  const [confirmId, setConfirmId] = useState(null);
  const [f, setF] = useState({ q: "", branch: "", year: "", minCgpa: "", incomplete: false });

  function buildQuery() {
    const p = new URLSearchParams();
    if (f.q) p.set("q", f.q);
    if (f.branch) p.set("branch", f.branch);
    if (f.year) p.set("year", f.year);
    if (f.minCgpa) p.set("minCgpa", f.minCgpa);
    if (f.incomplete) p.set("incomplete", "1");
    return p.toString();
  }

  function load() {
    const qs = buildQuery();
    api(`/admin/students${qs ? `?${qs}` : ""}`, { admin: true })
      .then(setStudents)
      .catch((e) => onFlash({ type: "", text: e.message }));
  }

  useEffect(() => {
    load();
  }, [f.branch, f.year, f.incomplete]);

  async function toggleDisable(s) {
    try {
      await api(`/admin/students/${s.id}`, {
        method: "PATCH",
        body: { disabled: !s.disabled },
        admin: true,
      });
      onFlash({ type: "ok", text: `${s.fullName || s.mis} ${s.disabled ? "enabled" : "disabled"}.` });
      load();
    } catch (e) {
      onFlash({ type: "", text: e.message });
    }
  }

  async function deleteStudent(s) {
    try {
      await api(`/admin/students/${s.id}`, { method: "DELETE", admin: true });
      setConfirmId(null);
      onFlash({ type: "ok", text: `Deleted student ${s.mis} and their login account.` });
      load();
    } catch (e) {
      onFlash({ type: "", text: e.message });
    }
  }

  return (
    <div className="stack">
      <div className="card stack-sm">
        <div className="grid-3">
          <input
            placeholder="Search MIS, name, or email…"
            value={f.q}
            onChange={(e) => setF({ ...f, q: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && load()}
          />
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
        </div>
        <div className="row between">
          <div className="row" style={{ flex: "1 1 260px" }}>
            <input
              type="number"
              step="0.1"
              min="0"
              max="10"
              placeholder="Min CGPA"
              style={{ maxWidth: 140 }}
              value={f.minCgpa}
              onChange={(e) => setF({ ...f, minCgpa: e.target.value })}
            />
            <label className="row small" style={{ gap: 6 }}>
              <input
                type="checkbox"
                checked={f.incomplete}
                onChange={(e) => setF({ ...f, incomplete: e.target.checked })}
              />
              Incomplete only
            </label>
          </div>
          <div className="action-bar">
            <button className="btn secondary sm" onClick={load}>
              Apply filter
            </button>
            <a href={`${BASE_PATH}/api/admin/students/export.csv?${buildQuery()}`} className="btn sm">
              Export CSV
            </a>
          </div>
        </div>
      </div>

      <div className="table-wrap desktop-only">
        <table>
          <thead>
            <tr>
              <th>MIS</th>
              <th>Name &amp; Email</th>
              <th>Branch</th>
              <th>Year</th>
              <th>CGPA</th>
              <th>Status</th>
              <th>Documents</th>
              <th>Account</th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 ? (
              <tr>
                <td colSpan={8} className="muted">
                  No students match these filters.
                </td>
              </tr>
            ) : (
              students.map((s) => (
                <tr key={s.id}>
                  <td>{s.mis}</td>
                  <td>
                    <div>{s.fullName || <span className="muted">—</span>}</div>
                    <div className="small muted">{s.email}</div>
                  </td>
                  <td className="small">{s.branch || "—"}</td>
                  <td className="small">{s.year || "—"}</td>
                  <td>{typeof s.cgpa === "number" ? s.cgpa : "—"}</td>
                  <td>
                    <span className={`badge ${s.profileComplete ? "ok" : "warn"}`}>
                      {s.profileComplete ? "Complete" : "Incomplete"}
                    </span>
                  </td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      {s.files?.marksheet && (
                        <button
                          className="btn secondary sm"
                          onClick={() => openFile(`/admin/students/${s.id}/files/marksheet`, { admin: true })}
                        >
                          Marksheet
                        </button>
                      )}
                      {s.files?.cv && (
                        <button
                          className="btn secondary sm"
                          onClick={() => openFile(`/admin/students/${s.id}/files/cv`, { admin: true })}
                        >
                          CV
                        </button>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      {confirmId === s.id ? (
                        <>
                          <button className="btn danger sm" onClick={() => deleteStudent(s)}>
                            Confirm
                          </button>
                          <button className="btn quiet sm" onClick={() => setConfirmId(null)}>
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button className="btn secondary sm" onClick={() => toggleDisable(s)}>
                            {s.disabled ? "Enable" : "Disable"}
                          </button>
                          <button className="btn danger sm" onClick={() => setConfirmId(s.id)}>
                            Delete
                          </button>
                        </>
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
        {students.length === 0 ? (
          <div className="card muted">No students match these filters.</div>
        ) : (
          students.map((s) => (
            <div key={s.id} className="card stack-sm">
              <div className="row between" style={{ alignItems: "flex-start" }}>
                <div>
                  <strong>{s.fullName || "Unnamed student"}</strong>
                  <div className="small muted">MIS {s.mis}</div>
                  <div className="small muted">{s.email}</div>
                </div>
                <span className={`badge ${s.profileComplete ? "ok" : "warn"}`}>
                  {s.profileComplete ? "Complete" : "Incomplete"}
                </span>
              </div>
              <div className="small muted">
                {s.branch || "No branch"} · {s.year || "No year"} · CGPA {typeof s.cgpa === "number" ? s.cgpa : "—"}
              </div>
              <div className="mobile-card-actions">
                {s.files?.marksheet && (
                  <button
                    className="btn secondary sm"
                    onClick={() => openFile(`/admin/students/${s.id}/files/marksheet`, { admin: true })}
                  >
                    Marksheet
                  </button>
                )}
                {s.files?.cv && (
                  <button
                    className="btn secondary sm"
                    onClick={() => openFile(`/admin/students/${s.id}/files/cv`, { admin: true })}
                  >
                    CV
                  </button>
                )}
                {confirmId === s.id ? (
                  <>
                    <button className="btn danger sm" onClick={() => deleteStudent(s)}>
                      Confirm delete
                    </button>
                    <button className="btn quiet sm" onClick={() => setConfirmId(null)}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button className="btn secondary sm" onClick={() => toggleDisable(s)}>
                      {s.disabled ? "Enable" : "Disable"}
                    </button>
                    <button className="btn danger sm" onClick={() => setConfirmId(s.id)}>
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
