"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Loading } from "@/components/ui";

function VerifyInner() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const { user, loading, refresh, signOut } = useAuth();

  const [msg, setMsg] = useState({ type: "", text: "" });
  const [cooldown, setCooldown] = useState(0);
  const [verifying, setVerifying] = useState(!!token);
  const [verifiedEmail, setVerifiedEmail] = useState("");

  useEffect(() => {
    const saved = sessionStorage.getItem("verifyStatus");
    if (saved) {
      try {
        setMsg(JSON.parse(saved));
      } catch {}
      sessionStorage.removeItem("verifyStatus");
    }
  }, []);

  // The emailed link lands here with ?token=...; confirm it with the API.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await api("/auth/verify-email", { method: "POST", body: { token } });
        if (cancelled) return;
        setVerifiedEmail(res.email);
        setMsg({ type: "ok", text: "Your email address is verified." });
        const me = await refresh();
        if (me?.emailVerified) router.replace("/profile");
      } catch (e) {
        if (!cancelled) setMsg({ type: "", text: e.message || "Could not verify this link." });
      } finally {
        if (!cancelled) setVerifying(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, refresh, router]);

  useEffect(() => {
    if (cooldown > 0) {
      const t = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [cooldown]);

  useEffect(() => {
    if (verifying || loading) return;
    if (verifiedEmail && !user) return;
    if (!user) router.replace("/login");
    else if (user.emailVerified) router.replace("/dashboard");
  }, [verifying, loading, user, verifiedEmail, router]);

  async function resend() {
    try {
      const res = await api("/auth/resend-verification", { method: "POST" });
      setMsg({
        type: res.mailSent === false ? "warn" : "ok",
        text:
          res.mailSent === false
            ? "We could not send the email right now. Try again in a few minutes."
            : `Verification email sent to ${user.email}. Check your Inbox and Spam/Junk folder.`,
      });
      setCooldown(60);
    } catch (e) {
      setMsg({ type: "", text: e.message || "Could not send the email." });
    }
  }

  async function check() {
    const me = await refresh();
    if (me?.emailVerified) router.replace("/profile");
    else setMsg({ type: "warn", text: "Your email is not verified yet. Open the link in the email first." });
  }

  if (verifying || loading) return <Loading />;

  if (verifiedEmail && !user) {
    return (
      <div className="auth">
        <h1>Email verified</h1>
        <div className="stack">
          <p>
            <strong>{verifiedEmail}</strong> is now verified. Sign in to continue.
          </p>
          <Link href="/login" className="btn">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  if (!user) return <Loading />;

  return (
    <div className="auth">
      <h1>Verify your email</h1>
      <div className="stack">
        <p>
          We sent a verification link to <strong>{user.email}</strong>. Open the link, then come back and continue.
        </p>
        <p className="small muted">
          If you don’t see it in 1–2 minutes, check your <strong>Spam / Junk</strong> folder for an email from{" "}
          <code>coepcampus@gmail.com</code>.
        </p>
        {msg.text && <div className={`alert ${msg.type}`}>{msg.text}</div>}
        <div className="row">
          <button className="btn" onClick={check}>
            I have verified
          </button>
          <button className="btn secondary" onClick={resend} disabled={cooldown > 0}>
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend email"}
          </button>
        </div>
        <div>
          <button
            className="btn quiet"
            onClick={() => {
              signOut();
              router.replace("/login");
            }}
          >
            Use a different account
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Verify() {
  return (
    <Suspense fallback={<Loading />}>
      <VerifyInner />
    </Suspense>
  );
}
