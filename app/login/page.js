"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { saveSession } from "@/lib/session";
import { useAuth } from "@/lib/auth-context";
import { isValidCOEPEmail } from "@/lib/validate";
import { Field } from "@/components/ui";

export default function Login() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const e = sessionStorage.getItem("authError");
    if (e) {
      setError(e);
      sessionStorage.removeItem("authError");
    }
    const done = sessionStorage.getItem("resetDone");
    if (done) {
      setInfo(done);
      sessionStorage.removeItem("resetDone");
    }
  }, []);

  async function submit(ev) {
    ev.preventDefault();
    setError("");
    setInfo("");
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidCOEPEmail(cleanEmail)) return setError("Use your @coeptech.ac.in email address.");

    setBusy(true);
    try {
      const res = await api("/auth/login", { method: "POST", body: { email: cleanEmail, password } });
      saveSession(res.token, res.user);
      await refresh();
      router.replace(res.user.emailVerified ? "/dashboard" : "/verify");
    } catch (err) {
      setError(err.status === 429 ? "Too many attempts. Try again in a few minutes." : err.message);
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setError("");
    setInfo("");
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidCOEPEmail(cleanEmail)) {
      return setError("Enter your @coeptech.ac.in email first to reset your password.");
    }
    setBusy(true);
    try {
      const res = await api("/auth/forgot-password", { method: "POST", body: { email: cleanEmail } });
      setInfo(res.message || "If that address has an account, a reset link is on its way.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <h1>Student sign in</h1>
      <form className="stack" onSubmit={submit}>
        {error && <div className="alert">{error}</div>}
        {info && <div className="alert ok">{info}</div>}
        <Field label="COEP email">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name23.branch@coeptech.ac.in"
            autoComplete="email"
            required
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </Field>
        <div className="row between">
          <button className="btn" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <button type="button" className="btn quiet sm" onClick={resetPassword} disabled={busy}>
            Forgot password?
          </button>
        </div>
        <p className="muted small">
          New student? <Link href="/register">Create an account</Link> · <Link href="/">Back to home</Link>
        </p>
      </form>
    </div>
  );
}
