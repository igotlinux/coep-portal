"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Field } from "@/components/ui";

export default function AdminLogin() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(ev) {
    ev.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/auth/admin/login", { method: "POST", body: { username, password }, admin: true });
      router.replace("/admin");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <h1>COEP Admin Portal</h1>
      <p className="muted small">Restricted to authorized CS Department administrators.</p>
      <form className="stack" onSubmit={submit}>
        {error && <div className="alert">{error}</div>}
        <Field label="Admin username">
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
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
        <button className="btn" disabled={busy}>
          {busy ? "Signing in…" : "Sign in to Admin Dashboard"}
        </button>
        <p className="small muted">
          <Link href="/">← Back to student portal</Link>
        </p>
      </form>
    </div>
  );
}
