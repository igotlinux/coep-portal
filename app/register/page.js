"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { saveSession } from "@/lib/session";
import { useAuth } from "@/lib/auth-context";
import { isValidCOEPEmail } from "@/lib/validate";
import { Field } from "@/components/ui";

export default function Register() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [f, setF] = useState({ mis: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(ev) {
    ev.preventDefault();
    setError("");
    const mis = f.mis.trim();
    const email = f.email.trim().toLowerCase();

    if (!/^\d{6,12}$/.test(mis)) return setError("MIS number must contain digits only (6 to 12 digits).");
    if (!isValidCOEPEmail(email)) return setError("Only @coeptech.ac.in email addresses are accepted.");
    if (f.password.length < 8) return setError("Password must be at least 8 characters.");
    if (f.password !== f.confirm) return setError("Passwords do not match.");

    setBusy(true);
    try {
      const res = await api("/auth/register", { method: "POST", body: { mis, email, password: f.password } });
      saveSession(res.token, res.user);
      await refresh();
      sessionStorage.setItem(
        "verifyStatus",
        JSON.stringify(
          res.mailSent
            ? { type: "ok", text: "Verification email sent. Check your Inbox and Junk/Spam folder." }
            : {
                type: "warn",
                text: "Your account was created, but we could not send the verification email. Click Resend email below.",
              }
        )
      );
      router.replace("/verify");
    } catch (err) {
      setError(err.status === 429 ? "Too many attempts. Try again in a few minutes." : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <h1>Create student account</h1>
      <form className="stack" onSubmit={submit}>
        {error && <div className="alert">{error}</div>}

        <Field label="MIS number" hint="Digits only. One MIS number can have only one account.">
          <input inputMode="numeric" value={f.mis} onChange={set("mis")} placeholder="112203001" required />
        </Field>
        <Field label="COEP email" hint="Only official @coeptech.ac.in addresses can register.">
          <input
            type="email"
            value={f.email}
            onChange={set("email")}
            placeholder="name23.branch@coeptech.ac.in"
            autoComplete="email"
            required
          />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <input
            type="password"
            value={f.password}
            onChange={set("password")}
            autoComplete="new-password"
            required
          />
        </Field>
        <Field label="Confirm password">
          <input
            type="password"
            value={f.confirm}
            onChange={set("confirm")}
            autoComplete="new-password"
            required
          />
        </Field>

        <button className="btn" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
        <p className="muted small">
          Already registered? <Link href="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
