import nodemailer from "nodemailer";

// Gmail SMTP. The account password must be a Google "App password"
// (Google Account -> Security -> 2-Step Verification -> App passwords).
const HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const PORT = Number(process.env.SMTP_PORT || 465);
const SECURE = String(process.env.SMTP_SECURE ?? "true") !== "false";
const USER = String(process.env.SMTP_USER || "").trim();
// Google shows app passwords in groups of four; the spaces are cosmetic.
const PASS = String(process.env.SMTP_PASS || "").replace(/\s+/g, "");
const FROM = process.env.MAIL_FROM || (USER ? `COEP CS Department <${USER}>` : "");
const CLIENT_ORIGIN = (process.env.CLIENT_ORIGIN || "http://localhost:3000").replace(/\/+$/, "");

export const mailConfigured = Boolean(USER && PASS);

let transporter = null;
function getTransport() {
  if (!mailConfigured) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: HOST,
      port: PORT,
      secure: SECURE,
      auth: { user: USER, pass: PASS },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return transporter;
}

export async function sendMail({ to, subject, text, html }) {
  const t = getTransport();
  if (!t) {
    console.warn(`[mail] SMTP is not configured - skipped "${subject}" to ${to}`);
    return { skipped: true };
  }
  return t.sendMail({ from: FROM, to, subject, text, html });
}

function layout({ heading, intro, buttonLabel, url, footer }) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2430;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;">
      <tr><td>
        <p style="margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#6b7280;">COEP CS Department Internship Portal</p>
        <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;">${heading}</h1>
        <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#374151;">${intro}</p>
        <p style="margin:0 0 24px;">
          <a href="${url}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:8px;">${buttonLabel}</a>
        </p>
        <p style="margin:0 0 8px;font-size:13px;color:#6b7280;">If the button does not work, copy this link into your browser:</p>
        <p style="margin:0 0 24px;font-size:13px;word-break:break-all;"><a href="${url}" style="color:#1d4ed8;">${url}</a></p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 16px;" />
        <p style="margin:0;font-size:12px;line-height:1.6;color:#6b7280;">${footer}</p>
      </td></tr>
    </table>
  </body>
</html>`;
}

// When SMTP is not configured the link is printed so local development still works.
function devLink(label, to, url) {
  if (process.env.NODE_ENV !== "production") {
    console.log(`[mail] ${label} for ${to}: ${url}`);
  }
}

export function sendVerificationEmail(to, token) {
  const url = `${CLIENT_ORIGIN}/verify?token=${encodeURIComponent(token)}`;
  devLink("verification link", to, url);
  return sendMail({
    to,
    subject: "Verify your COEP CS Internship Portal email",
    text: `Confirm your @coeptech.ac.in address to activate your COEP CS Department Internship Portal account:\n\n${url}\n\nThis link expires in 24 hours. If you did not register, ignore this email.`,
    html: layout({
      heading: "Verify your email address",
      intro: "Confirm your <strong>@coeptech.ac.in</strong> address to activate your COEP CS Department Internship Portal account.",
      buttonLabel: "Verify my email",
      url,
      footer: "This link expires in 24 hours and can be used once. If you did not create this account, you can safely ignore this email.",
    }),
  });
}

export function sendPasswordResetEmail(to, token) {
  const url = `${CLIENT_ORIGIN}/reset-password?token=${encodeURIComponent(token)}`;
  devLink("password reset link", to, url);
  return sendMail({
    to,
    subject: "Reset your COEP CS Internship Portal password",
    text: `Reset your COEP CS Department Internship Portal password here:\n\n${url}\n\nThis link expires in 1 hour. If you did not request a reset, ignore this email.`,
    html: layout({
      heading: "Reset your password",
      intro: "We received a request to reset the password for your COEP CS Department Internship Portal account.",
      buttonLabel: "Choose a new password",
      url,
      footer: "This link expires in 1 hour and can be used once. If you did not request a reset, no action is needed - your password stays unchanged.",
    }),
  });
}
