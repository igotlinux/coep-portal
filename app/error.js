"use client";

export default function ErrorPage({ error, reset }) {
  return (
    <div className="auth">
      <h1>Something went wrong</h1>
      <p className="muted">{error?.message || "An unexpected error occurred."}</p>
      <button className="btn" onClick={() => reset()}>
        Try again
      </button>
    </div>
  );
}
