"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { PageSkeleton } from "@/components/ui";
import ReportsTab from "@/components/admin/ReportsTab";
import StudentsTab from "@/components/admin/StudentsTab";
import OpportunitiesTab from "@/components/admin/OpportunitiesTab";
import ApplicationsTab from "@/components/admin/ApplicationsTab";
import SettingsTab from "@/components/admin/SettingsTab";

const TABS = [
  ["reports", "Overview & Reports", "Overview"],
  ["students", "Students", "Students"],
  ["opportunities", "Opportunities", "Roles"],
  ["applications", "Applications", "Apps"],
  ["settings", "Announcements & Audit", "More"],
];

function AdminTabIcon({ name }) {
  const props = {
    width: 19,
    height: 19,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };
  if (name === "reports") {
    return (
      <svg {...props}>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
    );
  }
  if (name === "students") {
    return (
      <svg {...props}>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }
  if (name === "opportunities") {
    return (
      <svg {...props}>
        <rect x="2" y="7" width="20" height="14" rx="2" />
        <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
      </svg>
    );
  }
  if (name === "applications") {
    return (
      <svg {...props}>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="13" y2="17" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const [ok, setOk] = useState(false);
  const [tab, setTab] = useState("reports");
  const [stats, setStats] = useState(null);
  const [opps, setOpps] = useState([]);
  const [flash, setFlash] = useState({ type: "", text: "" });

  async function reloadCore() {
    const [st, os] = await Promise.all([
      api("/admin/stats", { admin: true }),
      api("/admin/opportunities", { admin: true }),
    ]);
    setStats(st);
    setOpps(os);
  }

  useEffect(() => {
    api("/auth/admin/me", { admin: true })
      .then(() => {
        setOk(true);
        return reloadCore();
      })
      .catch(() => router.replace("/admin/login"));
  }, [router]);

  useEffect(() => {
    if (!flash.text) return;
    const t = setTimeout(() => setFlash({ type: "", text: "" }), 5500);
    return () => clearTimeout(t);
  }, [flash.text]);

  async function logout() {
    await api("/auth/admin/logout", { method: "POST", admin: true });
    router.replace("/admin/login");
  }

  if (!ok || !stats) {
    return (
      <>
        <header className="topbar">
          <div className="container bar">
            <span className="brand">COEP Admin</span>
            <div style={{ flex: 1 }} />
            <span className="badge info hide-mobile">Admin only</span>
          </div>
        </header>
        <main className="container page">
          <PageSkeleton cards={3} />
        </main>
      </>
    );
  }

  return (
    <>
      <header className="topbar">
        <div className="container bar">
          <span className="brand">COEP Admin</span>
          <div style={{ flex: 1 }} />
          <span className="badge info hide-mobile">Admin only</span>
          <button className="btn quiet sm" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>

      <main className="container page has-bottom-nav stack">
        <div className="tabs desktop-tabs">
          {TABS.map(([k, label]) => (
            <button key={k} className={tab === k ? "active" : ""} onClick={() => setTab(k)}>
              {label}
            </button>
          ))}
        </div>

        {flash.text && (
          <div className={`alert ${flash.type} flash-banner`}>
            <span>{flash.text}</span>
            <button
              type="button"
              className="flash-close"
              aria-label="Dismiss message"
              onClick={() => setFlash({ type: "", text: "" })}
            >
              ×
            </button>
          </div>
        )}

        {tab === "reports" && <ReportsTab stats={stats} />}
        {tab === "students" && <StudentsTab branches={stats.branches} years={stats.years} onFlash={setFlash} />}
        {tab === "opportunities" && (
          <OpportunitiesTab
            opps={opps}
            branches={stats.branches}
            years={stats.years}
            backlogPolicies={stats.backlogPolicies || ["Not specified", "No active backlogs"]}
            onReload={reloadCore}
            onFlash={setFlash}
          />
        )}
        {tab === "applications" && (
          <ApplicationsTab
            opps={opps}
            branches={stats.branches}
            years={stats.years}
            onFlash={setFlash}
          />
        )}
        {tab === "settings" && <SettingsTab onFlash={setFlash} />}
      </main>

      <nav className="bottom-nav cols-5" aria-label="Admin navigation">
        {TABS.map(([k, _label, shortLabel]) => (
          <button
            key={k}
            type="button"
            className={tab === k ? "active" : ""}
            onClick={() => {
              setTab(k);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <AdminTabIcon name={k} />
            <span>{shortLabel}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
