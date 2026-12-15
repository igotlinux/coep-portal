"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace(user.emailVerified ? "/dashboard" : "/verify");
  }, [loading, user, router]);

  return (
    <div className="auth">
      <h1>COEP CS Department Internship Portal</h1>
      <p className="muted">
        Centralized Internship Portal for the Department of Computer Science (CS &amp; Robotics and AI), COEP
        Technological University. Maintain your profile, browse department internships, and mark your interest.
      </p>
      <div className="stack">
        <div className="card stack-sm">
          <h3>Student Portal</h3>
          <p className="muted small">Register with your MIS number and @coeptech.ac.in email address.</p>
          <div className="row">
            <Link href="/login" className="btn">
              Student sign in
            </Link>
            <Link href="/register" className="btn secondary">
              Create student account
            </Link>
          </div>
        </div>
        <div className="row between small muted">
          <span>CS Department</span>
          <Link href="/admin/login">Admin portal →</Link>
        </div>
      </div>
    </div>
  );
}
