"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

const icons = {
  "/dashboard": (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  ),
  "/opportunities": (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
    </svg>
  ),
  "/applications": (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  ),
  "/profile": (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M20 21a8 8 0 1 0-16 0" />
    </svg>
  ),
};

const links = [
  ["/dashboard", "Dashboard", "Home"],
  ["/opportunities", "Internships", "Internships"],
  ["/applications", "Interested", "Interested"],
  ["/profile", "Profile", "Profile"],
];

export default function Shell({ children }) {
  const path = usePathname();
  const router = useRouter();
  const { student, signOut } = useAuth();

  return (
    <>
      <header className="topbar">
        <div className="container bar">
          <Link href="/dashboard" className="brand">
            COEP CS Internships
          </Link>
          <nav className="desktop-nav" aria-label="Main navigation">
            {links.map(([href, label]) => (
              <Link key={href} href={href} className={path.startsWith(href) ? "active" : ""}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="who">
            <span className="muted small who-name">{student?.firstName || student?.fullName || student?.email}</span>
            <button
              className="btn quiet sm"
              onClick={() => {
                signOut();
                router.replace("/login");
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="container page has-bottom-nav">{children}</main>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {links.map(([href, , shortLabel]) => {
          const active = path.startsWith(href);
          return (
            <Link key={href} href={href} className={active ? "active" : ""}>
              <span aria-hidden="true">{icons[href]}</span>
              <span>{shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
