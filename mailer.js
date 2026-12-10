const path = require('path');
const fs = require('fs');
const nodemailer = require('nodemailer');
const { UPLOAD_DIR } = require('./db');

// Gmail-এর মোট attachment limit ~25 MB। তার বেশি হলে বাকি ফাইল email-এ যাবে না।
const MAX_ATTACH_BYTES = 23 * 1024 * 1024;

function buildAttachments(documents) {
  const attachments = [];
  let total = 0;
  let skipped = 0;
  for (const d of documents || []) {
    const full = path.join(UPLOAD_DIR, d.stored_name);
    if (!fs.existsSync(full)) continue;
    const size = fs.statSync(full).size;
    if (total + size > MAX_ATTACH_BYTES) { skipped++; continue; }
    attachments.push({ filename: d.original_name, path: full });
    total += size;
  }
  return { attachments, skipped, total };
}

const SERVICE_LABELS = {
  nie_tie: 'NIE / TIE Appointment',
  huella: 'Cita para Huella (TIE fingerprint)',
  certificado: 'Certificado / Padron Cita'
};

const STATUS_LABELS = {
  new: 'New submission',
  reviewing: 'Under review',
  booked: 'Appointment booked',
  done: 'Completed',
  rejected: 'Rejected'
};

function isConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

async function sendNewSubmissionEmail(sub) {
  const to = process.env.NOTIFY_EMAIL || process.env.SMTP_USER;
  if (!isConfigured() || !to) {
    console.log(`[EMAIL SKIPPED] New submission ${sub.ref} from ${sub.name} <${sub.email}>`);
    return { sent: false, reason: 'smtp_not_configured' };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    secure: String(process.env.SMTP_SECURE) !== 'false',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });

  const docList = (sub.documents || [])
    .map(d => `<li>${escapeHtml(d.original_name)} (${(d.size / 1024).toFixed(0)} KB)</li>`)
    .join('') || '<li>No files</li>';

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#1c1f2b;max-width:600px;margin:0 auto">
      <div style="background:#9e1b32;padding:16px 20px;border-radius:8px 8px 0 0">
        <h2 style="color:#fff;margin:0;font-size:18px">New Cita Submission — ${escapeHtml(sub.ref)}</h2>
      </div>
      <div style="border:1px solid #e3e6ec;border-top:none;padding:20px;border-radius:0 0 8px 8px">
        <table style="width:100%;border-collapse:collapse;font-size:14px">
          <tr><td style="padding:6px 0;color:#6b7280">Name</td><td><b>${escapeHtml(sub.name)}</b></td></tr>
          <tr><td style="padding:6px 0;color:#6b7280">Email</td><td>${escapeHtml(sub.email)}</td></tr>
          <tr><td style="padding:6px 0;color:#6b7280">Phone</td><td>${escapeHtml(sub.phone)}</td></tr>
          <tr><td style="padding:6px 0;color:#6b7280">Nationality</td><td>${escapeHtml(sub.nationality || '-')}</td></tr>
          <tr><td style="padding:6px 0;color:#6b7280">Passport</td><td>${escapeHtml(sub.passport_no || '-')}</td></tr>
          <tr><td style="padding:6px 0;color:#6b7280">NIE</td><td>${escapeHtml(sub.nie_no || '-')}</td></tr>
          <tr><td style="padding:6px 0;color:#6b7280">Service</td><td><b>${SERVICE_LABELS[sub.service] || escapeHtml(sub.service)}</b></td></tr>
          <tr><td style="padding:6px 0;color:#6b7280">Office / City</td><td>${escapeHtml(sub.office_city || '-')}</td></tr>
          <tr><td style="padding:6px 0;color:#6b7280">Preferred date</td><td>${escapeHtml(sub.preferred_date || '-')}</td></tr>
          <tr><td style="padding:6px 0;color:#6b7280">Address</td><td>${escapeHtml(sub.address || '-')}</td></tr>
        </table>
        ${sub.notes ? `<p style="font-size:14px;background:#f6f7f9;padding:12px;border-radius:6px"><b>Notes:</b><br>${escapeHtml(sub.notes)}</p>` : ''}
        <h3 style="font-size:15px;margin:20px 0 8px">Documents (${(sub.documents || []).length})</h3>
        <ul style="font-size:14px;margin:0;padding-left:20px">${docList}</ul>
        <p style="margin-top:24px">
          <a href="http://localhost:${process.env.PORT || 3000}/admin.html"
             style="background:#9e1b32;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;display:inline-block">
             Open Admin Panel
          </a>
        </p>
      </div>
    </div>`;

  const { attachments, skipped } = buildAttachments(sub.documents);

  await transporter.sendMail({
    from: `"Cita Booking" <${process.env.SMTP_USER}>`,
    to,
    subject: `New Cita Submission ${sub.ref} — ${sub.name} (${attachments.length} docs)`,
    html,
    attachments
  });
  if (skipped) {
    console.log(`[MAIL] ${sub.ref}: ${skipped} file(s) skipped (over 23 MB email limit)`);
  }
  return { sent: true, attached: attachments.length, skipped };
}

async function sendStatusEmail(sub, status) {
  if (!isConfigured()) return { sent: false, reason: 'smtp_not_configured' };
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    secure: String(process.env.SMTP_SECURE) !== 'false',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  await transporter.sendMail({
    from: `"Cita Booking" <${process.env.SMTP_USER}>`,
    to: sub.email,
    subject: `Your cita request ${sub.ref} — ${STATUS_LABELS[status] || status}`,
    html: `
      <div style="font-family:Arial,Helvetica,sans-serif;color:#1c1f2b;max-width:600px;margin:0 auto">
        <p>Dear <b>${escapeHtml(sub.name)}</b>,</p>
        <p>Your cita request <b>${escapeHtml(sub.ref)}</b> status is now:
           <b style="color:#9e1b32">${STATUS_LABELS[status] || escapeHtml(status)}</b>.</p>
        ${sub.admin_note ? `<p style="background:#f6f7f9;padding:12px;border-radius:6px">${escapeHtml(sub.admin_note)}</p>` : ''}
        <p>You can check anytime at <a href="http://localhost:${process.env.PORT || 3000}/status.html">status page</a> using your reference number.</p>
        <p>Thank you,<br>Cita Booking Team</p>
      </div>`
  });
  return { sent: true };
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

module.exports = { sendNewSubmissionEmail, sendStatusEmail, isConfigured };
