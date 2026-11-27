import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

const appName = () => process.env.APP_NAME || "Konferencia";
export const appUrl = (path = "") => `${(process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "")}${path}`;

let transporter: Transporter | null = null;
function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
  });
  return transporter;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function layout(title: string, paragraphs: string[], action?: { label: string; url: string }) {
  const linkify = (s: string) => s.replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" style="color:#1d35d7">${u}</a>`);
  const body = paragraphs.map((p) => `<p style="margin:0 0 14px">${linkify(escapeHtml(p))}</p>`).join("");
  const button = action
    ? `<p style="margin:24px 0"><a href="${action.url}" style="background:#1e3a8a;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">${escapeHtml(action.label)}</a></p><p style="font-size:12px;color:#64748b">Ha a gomb nem működik, másold be ezt a címet a böngésződbe:<br>${action.url}</p>`
    : "";
  return `<!doctype html><html><body style="font-family:Arial,sans-serif;background:#f1f5f9;padding:24px;color:#0f172a"><div style="max-width:560px;margin:auto;background:#fff;border-radius:12px;padding:32px"><h2 style="margin-top:0;color:#1e3a8a">${escapeHtml(title)}</h2>${body}${button}<hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0"><p style="font-size:12px;color:#64748b">${escapeHtml(appName())}</p></div></body></html>`;
}

export async function sendMail(opts: {
  to: string;
  subject: string;
  title?: string;
  paragraphs: string[];
  action?: { label: string; url: string };
}) {
  const html = layout(opts.title ?? opts.subject, opts.paragraphs, opts.action);
  const text = [...opts.paragraphs, opts.action ? `${opts.action.label}: ${opts.action.url}` : ""].join("\n\n");
  const t = getTransporter();
  if (!t) {
    console.log(`\n[E-MAIL] Címzett: ${opts.to}\nTárgy: ${opts.subject}\n${text}\n`);
    return;
  }
  try {
    await t.sendMail({ from: process.env.MAIL_FROM || `${appName()} <no-reply@localhost>`, to: opts.to, subject: opts.subject, html, text });
  } catch (err) {
    console.error("[E-MAIL] Küldési hiba:", err);
  }
}
