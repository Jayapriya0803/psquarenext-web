import nodemailer from "nodemailer";

/** True when SMTP_* env vars are set, so emails can actually be sent. */
export const mailConfigured = Boolean(
  process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
);

export async function sendMail(to: string, subject: string, text: string) {
  if (!mailConfigured) {
    // Local dev without SMTP: print the email so the link can still be used.
    console.log(`\n--- EMAIL (SMTP not configured) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n---\n`);
    return;
  }

  const port = Number(process.env.SMTP_PORT || 465);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    // Gmail shows App Passwords as "abcd efgh ijkl mnop"; the spaces aren't part of it.
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS?.replace(/\s+/g, "") },
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
  });
}
