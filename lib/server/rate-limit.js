import { HttpError } from "./util.js";

const buckets = (globalThis.__coepRateLimits ||= new Map());

export function getClientIp(req) {
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const parts = fwd.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return "local";
}

export function checkRateLimit(
  key,
  { windowMs = 15 * 60 * 1000, max = 50, message = "Too many attempts. Try again later." } = {}
) {
  const now = Date.now();
  if (buckets.size > 1000) {
    for (const [k, v] of buckets) {
      if (v.resetAt <= now) buckets.delete(k);
    }
  }
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (entry.count >= max) {
    throw new HttpError(429, message);
  }
  entry.count += 1;
}
