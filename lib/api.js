import { getToken } from "./session";

export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || "").trim().replace(/\/+$/, "");

export function authHeader() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// admin: true -> relies on the httpOnly admin_session cookie. Otherwise sends the student session token.
export async function api(path, { method = "GET", body, form, admin = false } = {}) {
  const headers = admin ? {} : authHeader();
  let payload;
  if (form) {
    payload = form;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${BASE_PATH}/api${path}`, {
    method,
    headers,
    body: payload,
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Something went wrong. Try again.");
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function fetchBlobUrl(path, { admin = false } = {}) {
  const headers = admin ? {} : authHeader();
  const res = await fetch(`${BASE_PATH}/api${path}`, { headers, credentials: "same-origin" });
  if (!res.ok) return null;
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function openFile(path, { admin = false, onError } = {}) {
  const url = await fetchBlobUrl(path, { admin });
  if (!url) {
    onError?.("File not available.");
    return false;
  }
  window.open(url, "_blank");
  return true;
}

export async function copyText(text) {
  const value = String(text ?? "");
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall through to legacy textarea copy (needed on mobile HTTP / restricted contexts)
    }
  }
  if (typeof document === "undefined") return false;
  const ta = document.createElement("textarea");
  ta.value = value;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.top = "-9999px";
  ta.style.left = "-9999px";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  ta.setSelectionRange(0, value.length);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}
