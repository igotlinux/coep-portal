"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Field, Loading } from "@/components/ui";

function ResetInner() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(ev) {
    ev.preventDefault();
    setError("");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");
    setBusy(true);
    try {
      await api("/auth/reset-password", { method: "POST", body: { token, password } });
      sessionStorage.setItem("resetDone", "Password updated. Sign in with your new password.");
      router.replace("/login");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <div className="auth">
        <h1>Reset password</h1>
        <div className="stack">
          <div className="alert">This reset link is incomplete. Request a new one from the sign-in page.</div>
          <Link href="/login" className="btn">
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth">
      <h1>Choose a new password</h1>
      <form className="stack" onSubmit={submit}>
        {error && <div className="alert">{error}</div>}
        <Field label="New password" hint="At least 8 characters.">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
          />
        </Field>
        <Field label="Confirm new password">
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            required
          />
        </Field>
        <button className="btn" disabled={busy}>
          {busy ? "Saving…" : "Update password"}
        </button>
        <p className="muted small">
          <Link href="/login">Back to sign in</Link>
        </p>
      </form>
    </div>
  );
}

export default function ResetPassword() {
  return (
    <Suspense fallback={<Loading />}>
      <ResetInner />
    </Suspense>
  );
}
