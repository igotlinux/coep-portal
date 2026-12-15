"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Field } from "@/components/ui";

export default function SettingsTab({ onFlash }) {
  const [announcements, setAnnouncements] = useState([]);
  const [logs, setLogs] = useState([]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  function load() {
    Promise.all([
      api("/admin/announcements", { admin: true }),
      api("/admin/audit-logs", { admin: true }),
    ])
      .then(([a, l]) => {
        setAnnouncements(a);
        setLogs(l);
      })
      .catch((e) => onFlash({ type: "", text: e.message }));
  }

  useEffect(() => {
    load();
  }, []);

  async function postAnnouncement(ev) {
    ev.preventDefault();
    try {
      await api("/admin/announcements", { method: "POST", body: { title, message }, admin: true });
      setTitle("");
      setMessage("");
      onFlash({ type: "ok", text: "Announcement published to student dashboard." });
      load();
    } catch (e) {
      onFlash({ type: "", text: e.message });
    }
  }

  async function removeAnnouncement(id) {
    await api(`/admin/announcements/${id}`, { method: "DELETE", admin: true });
    load();
  }

  return (
    <div className="stack">
      <form className="card stack" onSubmit={postAnnouncement}>
        <h2>Publish placement announcement</h2>
        <Field label="Title">
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </Field>
        <Field label="Message">
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} required />
        </Field>
        <div>
          <button className="btn">Publish announcement</button>
        </div>
      </form>

      {announcements.length > 0 && (
        <div className="card stack-sm">
          <h2>Active announcements</h2>
          {announcements.map((a) => (
            <div key={a.id} className="row between" style={{ borderBottom: "1px solid var(--line)", paddingBottom: 8 }}>
              <div>
                <strong>{a.title}</strong>
                <div className="small muted">{a.message}</div>
              </div>
              <button className="btn danger sm" onClick={() => removeAnnouncement(a.id)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="card stack-sm">
        <h2>Recent admin audit logs</h2>
        <div className="table-wrap desktop-only">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Action</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={3} className="muted">
                    No activity recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.id}>
                    <td className="small muted">{new Date(l.at).toLocaleString("en-IN")}</td>
                    <td>
                      <code>{l.action}</code>
                    </td>
                    <td className="small muted">{JSON.stringify(l.details)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="mobile-only mobile-cards">
          {logs.length === 0 ? (
            <div className="small muted">No activity recorded yet.</div>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="card stack-sm" style={{ background: "#fafafa", padding: 12 }}>
                <div className="row between">
                  <code className="small">{l.action}</code>
                  <span className="small muted">{new Date(l.at).toLocaleString("en-IN")}</span>
                </div>
                <div className="small muted" style={{ wordBreak: "break-word" }}>
                  {JSON.stringify(l.details)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
