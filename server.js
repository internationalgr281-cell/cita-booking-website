require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const multer = require('multer');

const store = require('./db');
const mailer = require('./mailer');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

// ---------- Multer: file upload ----------
const ALLOWED_EXT = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_MIME = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

const storage = multer.diskStorage({
  destination(req, file, cb) { cb(null, store.UPLOAD_DIR); },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    cb(null, Date.now() + '-' + crypto.randomBytes(4).toString('hex') + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024, files: 12 },
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXT.has(ext) || !ALLOWED_MIME.has(file.mimetype)) {
      return cb(new Error('FILE_TYPE_NOT_ALLOWED'));
    }
    cb(null, true);
  }
});

// ---------- Sessions (admin) ----------
const sessions = new Map();
function createSession() {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, Date.now() + 1000 * 60 * 60 * 12);
  return token;
}
function validSession(token) {
  if (!token) return false;
  const exp = sessions.get(token);
  if (!exp) return false;
  if (Date.now() > exp) { sessions.delete(token); return false; }
  return true;
}
function requireAdmin(req, res, next) {
  const token = (req.headers.cookie || '').match(/admin_session=([^;]+)/)?.[1];
  if (!validSession(token)) return res.status(401).json({ error: 'unauthorized' });
  next();
}

// ---------- Helpers ----------
app.use(express.json({ limit: '256kb' }));

function validateSubmission(d) {
  const errors = [];
  if (!d.name || d.name.trim().length < 2) errors.push('Name is required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email || '')) errors.push('A valid email is required');
  if (!d.phone || d.phone.replace(/\D/g, '').length < 7) errors.push('A valid phone number is required');
  if (!d.service || !store.ALLOWED_SERVICES.includes(d.service)) errors.push('Please choose a service');
  return errors;
}

function publicView(s) {
  return {
    ref: s.ref, name: s.name, email: s.email, phone: s.phone, dob: s.dob,
    nationality: s.nationality, passport_no: s.passport_no, nie_no: s.nie_no,
    service: s.service, office_city: s.office_city, preferred_date: s.preferred_date,
    address: s.address, notes: s.notes, status: s.status, admin_note: s.admin_note,
    created_at: s.created_at, updated_at: s.updated_at,
    documents: (s.documents || []).map(doc => ({
      id: doc.id, original_name: doc.original_name, mime: doc.mime, size: doc.size
    }))
  };
}

// ---------- Public API ----------
app.post('/api/submissions', (req, res) => {
  upload.array('documents', 12)(req, res, err => {
    if (err) {
      const msg = err.code === 'LIMIT_FILE_SIZE'
        ? 'Each file must be under 8 MB'
        : err.message === 'FILE_TYPE_NOT_ALLOWED'
          ? 'Only PDF, JPG, PNG or WEBP files are allowed'
          : 'Upload failed';
      return res.status(400).json({ error: msg });
    }
    try {
      const errors = validateSubmission(req.body || {});
      if (errors.length) return res.status(400).json({ error: errors.join('. ') });

      const files = req.files || [];
      if (files.length === 0) return res.status(400).json({ error: 'At least one document is required' });

      const sub = store.createSubmission(req.body, files);
      res.status(201).json({ ok: true, ref: sub.ref, submission: publicView(sub) });

      mailer.sendNewSubmissionEmail(sub)
        .then(r => console.log(`[MAIL] ${sub.ref} notify:`, r.sent ? 'sent' : r.reason))
        .catch(e => console.error(`[MAIL ERROR] ${sub.ref}:`, e.message));
    } catch (e) {
      console.error('[SUBMIT ERROR]', e);
      res.status(500).json({ error: 'Server error, please try again' });
    }
  });
});

app.get('/api/status/:ref', (req, res) => {
  const row = store.publicStatus(req.params.ref);
  if (!row) return res.status(404).json({ error: 'Reference not found' });
  res.json(row);
});

// ---------- Admin API ----------
app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (!password) return res.status(400).json({ error: 'Password required' });
  const ok = password === ADMIN_PASSWORD
    || (bcrypt.compareSync(password, process.env.ADMIN_PASSWORD_HASH || ''));
  if (!ok) return res.status(401).json({ error: 'Wrong password' });
  const token = createSession();
  res.setHeader('Set-Cookie', `admin_session=${token}; HttpOnly; Path=/; Max-Age=43200; SameSite=Lax`);
  res.json({ ok: true });
});

app.post('/api/admin/logout', (req, res) => {
  const token = (req.headers.cookie || '').match(/admin_session=([^;]+)/)?.[1];
  if (token) sessions.delete(token);
  res.setHeader('Set-Cookie', 'admin_session=; HttpOnly; Path=/; Max-Age=0');
  res.json({ ok: true });
});

app.get('/api/admin/session', (req, res) => {
  const token = (req.headers.cookie || '').match(/admin_session=([^;]+)/)?.[1];
  res.json({ auth: validSession(token) });
});

app.get('/api/admin/stats', requireAdmin, (req, res) => {
  res.json(store.stats());
});

app.get('/api/admin/submissions', requireAdmin, (req, res) => {
  res.json({ items: store.listSubmissions({ status: req.query.status, q: req.query.q }) });
});

app.get('/api/admin/submissions/:id', requireAdmin, (req, res) => {
  const s = store.getSubmissionById(Number(req.params.id));
  if (!s) return res.status(404).json({ error: 'Not found' });
  res.json(publicView(s));
});

app.patch('/api/admin/submissions/:id', requireAdmin, (req, res) => {
  const { status, admin_note } = req.body || {};
  if (status && !store.ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const updated = store.updateSubmission(Number(req.params.id), { status, admin_note });
  if (!updated) return res.status(404).json({ error: 'Not found' });
  res.json(publicView(updated));

  if (status && status !== updated.status) return;
  if (status) {
    mailer.sendStatusEmail(updated, status)
      .then(r => console.log(`[MAIL] ${updated.ref} status→${status}:`, r.sent ? 'sent' : r.reason))
      .catch(e => console.error(`[MAIL ERROR] ${updated.ref}:`, e.message));
  }
});

app.get('/api/admin/documents/:id', requireAdmin, (req, res) => {
  const doc = store.getDocument(Number(req.params.id));
  if (!doc) return res.status(404).json({ error: 'Not found' });
  const full = path.join(store.UPLOAD_DIR, doc.stored_name);
  if (!fs.existsSync(full)) return res.status(404).json({ error: 'File missing on disk' });
  res.download(full, doc.original_name);
});

// ---------- Static ----------
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(store.UPLOAD_DIR));

app.get('/api/health', (req, res) => res.json({ ok: true, email: mailer.isConfigured() }));

app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(500).json({ error: 'Server error' });
});

app.listen(PORT, () => {
  console.log('--------------------------------------------------');
  console.log(`  Cita Booking Website running`);
  console.log(`  Site  : http://localhost:${PORT}`);
  console.log(`  Admin : http://localhost:${PORT}/admin.html`);
  console.log(`  Email : ${mailer.isConfigured() ? 'configured' : 'NOT configured (see .env)'}`);
  console.log('--------------------------------------------------');
});
