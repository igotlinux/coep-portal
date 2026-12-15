"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Shell from "@/components/Shell";
import { Field, PageSkeleton } from "@/components/ui";
import { api, openFile } from "@/lib/api";
import { useAuth, useGuard } from "@/lib/auth-context";

export default function Profile() {
  const ready = useGuard({ complete: false });
  const { student, setStudent } = useAuth();

  const [form, setForm] = useState({
    firstName: "",
    fatherName: "",
    surname: "",
    year: "",
    branch: "",
    cgpa: "",
    activeBacklogs: "0",
  });
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState("");

  useEffect(() => {
    if (!student) return;
    const parts = (student.fullName || "").trim().split(/\s+/).filter(Boolean);
    setForm({
      firstName: student.firstName || parts[0] || "",
      fatherName: student.fatherName || (parts.length >= 3 ? parts[1] : ""),
      surname: student.surname || (parts.length >= 2 ? parts.slice(parts.length >= 3 ? 2 : 1).join(" ") : ""),
      year: student.year || "",
      branch: student.branch || "",
      cgpa: student.cgpa ?? "",
      activeBacklogs: String(student.activeBacklogs ?? 0),
    });
  }, [student]);

  if (!ready || !student) {
    return (
      <Shell>
        <PageSkeleton cards={3} />
      </Shell>
    );
  }

  const checks = [
    ["Name", !!student.firstName],
    ["Father's Name", !!student.fatherName],
    ["Surname", !!student.surname],
    ["Current Academic Year", !!student.year],
    ["Branch", !!student.branch],
    ["CGPA", typeof student.cgpa === "number"],
    ["Last Semester Marksheet (PDF)", !!student.files?.marksheet],
    ["CV / Resume (PDF)", !!student.files?.cv],
  ];
  const doneCount = checks.filter(([, ok]) => ok).length;
  const pct = Math.round((doneCount / checks.length) * 100);

  async function saveProfile(ev) {
    ev.preventDefault();
    setMsg({ type: "", text: "" });
    setBusy("profile");
    try {
      const updated = await api("/student/profile", {
        method: "PUT",
        body: {
          firstName: form.firstName,
          fatherName: form.fatherName,
          surname: form.surname,
          year: form.year,
          branch: form.branch,
          cgpa: Number(form.cgpa),
          activeBacklogs: Number(form.activeBacklogs || 0),
        },
      });
      setStudent((prev) => ({ ...prev, ...updated }));
      setMsg({ type: "ok", text: "Profile details saved." });
    } catch (e) {
      setMsg({ type: "", text: e.message });
    } finally {
      setBusy("");
    }
  }

  async function upload(kind, file) {
    if (!file) return;
    setMsg({ type: "", text: "" });
    setBusy(kind);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const updated = await api(`/student/files/${kind}`, { method: "POST", form: fd });
      setStudent((prev) => ({ ...prev, ...updated }));
      setMsg({ type: "ok", text: `Uploaded ${kind} successfully.` });
    } catch (e) {
      setMsg({ type: "", text: e.message });
    } finally {
      setBusy("");
    }
  }

  return (
    <Shell>
      <div className="stack">
        <div className="row between">
          <div>
            <h1>Student profile</h1>
            <p className="muted">
              {student.profileComplete
                ? "Your profile is complete. You can browse and apply for internships."
                : "Complete all mandatory details and documents to unlock internship listings."}
            </p>
          </div>
          {student.profileComplete && (
            <Link href="/opportunities" className="btn">
              Browse internships →
            </Link>
          )}
        </div>

        <div className="card stack-sm">
          <div className="row between">
            <div className="row">
              <strong>Profile completion</strong>
              <span className={`badge ${student.profileComplete ? "ok" : "warn"}`}>
                {student.profileComplete ? "Complete" : "Incomplete"}
              </span>
            </div>
            <span className="small muted">
              {doneCount} of {checks.length} completed ({pct}%)
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <ul className="checklist">
            {checks.map(([label, ok]) => (
              <li key={label}>
                <span>{label}</span>
                <span className={`badge ${ok ? "ok" : ""}`}>{ok ? "Submitted" : "Required"}</span>
              </li>
            ))}
          </ul>
        </div>

        {msg.text && <div className={`alert ${msg.type}`}>{msg.text}</div>}

        <div className="grid-2">
          <form className="card stack" onSubmit={saveProfile}>
            <h2>Personal &amp; academic information</h2>
            <Field label="MIS Number" hint="Registered MIS cannot be changed.">
              <input value={student.mis || ""} disabled />
            </Field>
            <Field label="COEP Email">
              <input value={student.email || ""} disabled />
            </Field>
            <div className="grid-3">
              <Field label="Name">
                <input
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  placeholder="First name"
                  required
                />
              </Field>
              <Field label="Father's Name">
                <input
                  value={form.fatherName}
                  onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                  placeholder="Middle / father's name"
                  required
                />
              </Field>
              <Field label="Surname">
                <input
                  value={form.surname}
                  onChange={(e) => setForm({ ...form, surname: e.target.value })}
                  placeholder="Last name"
                  required
                />
              </Field>
            </div>
            <Field label="Current Year" hint="Select your current academic year, not graduation year.">
              <select
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                required
              >
                <option value="">Select year</option>
                {(student.years || []).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Branch">
              <select
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                required
              >
                <option value="">Select branch</option>
                {(student.branches || []).map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid-2">
              <Field label="CGPA (0–10)">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={form.cgpa}
                  onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                  required
                />
              </Field>
              <Field label="Active Backlogs">
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={form.activeBacklogs}
                  onChange={(e) => setForm({ ...form, activeBacklogs: e.target.value })}
                />
              </Field>
            </div>
            <button className="btn" disabled={busy === "profile"}>
              {busy === "profile" ? "Saving…" : "Save academic details"}
            </button>
          </form>

          <div className="stack">
            <div className="card stack-sm">
              <div className="row between">
                <h2>Last semester marksheet</h2>
                <span className={`badge ${student.files?.marksheet ? "ok" : "warn"}`}>
                  {student.files?.marksheet ? "Uploaded" : "Required"}
                </span>
              </div>
              <input
                type="file"
                accept="application/pdf"
                disabled={busy === "marksheet"}
                onChange={(e) => upload("marksheet", e.target.files?.[0])}
              />
              <div className="row between small muted">
                <span>PDF only (max 5 MB)</span>
                {student.files?.marksheet && (
                  <button
                    type="button"
                    className="btn secondary sm"
                    onClick={() => openFile("/student/files/marksheet")}
                  >
                    View marksheet
                  </button>
                )}
              </div>
            </div>

            <div className="card stack-sm">
              <div className="row between">
                <h2>CV / Resume</h2>
                <span className={`badge ${student.files?.cv ? "ok" : "warn"}`}>
                  {student.files?.cv ? `Uploaded (v${student.cvVersion || 1})` : "Required"}
                </span>
              </div>
              <input
                type="file"
                accept="application/pdf"
                disabled={busy === "cv"}
                onChange={(e) => upload("cv", e.target.files?.[0])}
              />
              <div className="row between small muted">
                <span>PDF only (max 5 MB). Updating CV does not alter previously submitted applications.</span>
                {student.files?.cv && (
                  <button type="button" className="btn secondary sm" onClick={() => openFile("/student/files/cv")}>
                    View current CV
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
