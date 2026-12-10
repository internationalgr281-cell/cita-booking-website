const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'cita.db'));

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS submissions (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    ref           TEXT UNIQUE NOT NULL,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL,
    phone         TEXT NOT NULL,
    dob           TEXT DEFAULT '',
    nationality   TEXT DEFAULT '',
    passport_no   TEXT DEFAULT '',
    nie_no        TEXT DEFAULT '',
    service       TEXT NOT NULL,
    office_city   TEXT DEFAULT '',
    preferred_date TEXT DEFAULT '',
    address       TEXT DEFAULT '',
    notes         TEXT DEFAULT '',
    status        TEXT NOT NULL DEFAULT 'new',
    admin_note    TEXT DEFAULT '',
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS documents (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    submission_id  INTEGER NOT NULL,
    original_name  TEXT NOT NULL,
    stored_name    TEXT NOT NULL,
    mime           TEXT DEFAULT '',
    size           INTEGER DEFAULT 0,
    created_at     TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_docs_submission ON documents(submission_id);
  CREATE INDEX IF NOT EXISTS idx_subs_status ON submissions(status);
`);

const ALLOWED_SERVICES = ['nie_tie', 'huella', 'certificado'];
const ALLOWED_STATUSES = ['new', 'reviewing', 'booked', 'done', 'rejected'];

function makeRef() {
  const n = crypto.randomBytes(4).readUInt32BE(0) % 900000 + 100000;
  return 'CT-' + new Date().getFullYear() + '-' + n;
}

function createSubmission(data, files) {
  const ref = makeRef();
  const insert = db.prepare(`
    INSERT INTO submissions
      (ref, name, email, phone, dob, nationality, passport_no, nie_no,
       service, office_city, preferred_date, address, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const info = insert.run(
    ref, data.name, data.email, data.phone, data.dob || '', data.nationality || '',
    data.passport_no || '', data.nie_no || '', data.service,
    data.office_city || '', data.preferred_date || '', data.address || '', data.notes || ''
  );
  const submissionId = Number(info.lastInsertRowid);

  const docInsert = db.prepare(`
    INSERT INTO documents (submission_id, original_name, stored_name, mime, size)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const f of files || []) {
    docInsert.run(submissionId, f.originalname, f.filename, f.mimetype || '', f.size || 0);
  }
  return getSubmissionById(submissionId);
}

function listSubmissions({ status, q } = {}) {
  let sql = 'SELECT * FROM submissions';
  const where = [];
  const params = [];
  if (status && ALLOWED_STATUSES.includes(status)) {
    where.push('status = ?');
    params.push(status);
  }
  if (q) {
    where.push('(name LIKE ? OR ref LIKE ? OR email LIKE ? OR phone LIKE ? OR passport_no LIKE ? OR nie_no LIKE ?)');
    const like = '%' + q + '%';
    params.push(like, like, like, like, like, like);
  }
  if (where.length) sql += ' WHERE ' + where.join(' AND ');
  sql += ' ORDER BY datetime(created_at) DESC';
  const rows = db.prepare(sql).all(...params);
  return rows.map(r => ({ ...r, documents: documentsFor(r.id) }));
}

function documentsFor(submissionId) {
  return db.prepare('SELECT * FROM documents WHERE submission_id = ? ORDER BY id').all(submissionId);
}

function getSubmissionById(id) {
  const row = db.prepare('SELECT * FROM submissions WHERE id = ?').get(id);
  if (!row) return null;
  return { ...row, documents: documentsFor(id) };
}

function getSubmissionByRef(ref) {
  const row = db.prepare('SELECT * FROM submissions WHERE ref = ?').get(String(ref || '').trim());
  if (!row) return null;
  return { ...row, documents: documentsFor(row.id) };
}

function getDocument(id) {
  return db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
}

function updateSubmission(id, { status, admin_note }) {
  const current = getSubmissionById(id);
  if (!current) return null;
  const nextStatus = status && ALLOWED_STATUSES.includes(status) ? status : current.status;
  const nextNote = admin_note !== undefined && admin_note !== null ? admin_note : current.admin_note;
  db.prepare(`
    UPDATE submissions SET status = ?, admin_note = ?, updated_at = datetime('now') WHERE id = ?
  `).run(nextStatus, nextNote, id);
  return getSubmissionById(id);
}

function stats() {
  const total = db.prepare('SELECT COUNT(*) AS c FROM submissions').get().c;
  const byStatus = {};
  for (const s of ALLOWED_STATUSES) {
    byStatus[s] = db.prepare('SELECT COUNT(*) AS c FROM submissions WHERE status = ?').get(s).c;
  }
  return { total, byStatus };
}

function publicStatus(ref) {
  const row = db.prepare('SELECT ref, status, created_at, updated_at, service FROM submissions WHERE ref = ?')
    .get(String(ref || '').trim());
  return row || null;
}

module.exports = {
  ALLOWED_SERVICES, ALLOWED_STATUSES, UPLOAD_DIR,
  createSubmission, listSubmissions, getSubmissionById, getSubmissionByRef,
  getDocument, updateSubmission, stats, publicStatus
};
