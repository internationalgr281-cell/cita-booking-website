/**
 * ==========================================================================
 *  CitaBooking — Google Apps Script backend
 * ==========================================================================
 *  This script turns a normal Google Sheet into the database behind the
 *  website: customer submissions, payment approval, the client's Start
 *  button, and the queue that Cita Hunter reads on your computer.
 *
 *  ---- HOW TO DEPLOY (about 5 minutes) ----
 *  1. Create a new Google Sheet.
 *  2. In the sheet:  Extensions  →  Apps Script
 *  3. Delete whatever is in Code.gs and paste this whole file in. Save.
 *  4. Change SITE_TOKEN and ADMIN_TOKEN below to your own secret words.
 *  5. In the function list (top bar) choose  setupSheet  and press Run
 *     once. It creates the header row. (It will ask you to authorise
 *     the script the first time — that is normal and safe.)
 *  6. Press  Deploy  →  New deployment  →  Type: Web app
 *        Execute as:  Me
 *        Who has access:  Anyone
 *     Press Deploy and copy the Web app URL (it ends with /exec).
 *  7. Paste that URL into  docs/config.js  on the website (sheetUrl).
 *  8. Keep ADMIN_TOKEN secret — it goes only into the Cita Hunter
 *     extension on your own computer, never into the website.
 * ==========================================================================
 */

var SITE_TOKEN  = 'citasite-2026-gr';
var ADMIN_TOKEN = 'citaadmin-2026-gr';
var SHEET_NAME  = 'Submissions';

// Uploaded documents are e-mailed here by the submit action below.
var NOTIFY_EMAIL = 'internationalgr281@gmail.com';

var COLS = [
  'Reference', 'Created', 'Name', 'Email', 'Phone', 'Nationality',
  'DocType', 'DocNumber', 'Service', 'Province', 'Office',
  'DateFrom', 'DateTo', 'Address', 'Notes',
  'Payment', 'PaidAt', 'StartRequested', 'BotStatus',
  'FoundDate', 'FoundTime', 'FoundOffice', 'UpdatedAt',
  'DateOfBirth'
];

/* ------------------------------------------------------------------ setup */

function setupSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  sh.clear();
  sh.appendRow(COLS);
  sh.getRange(1, 1, 1, COLS.length).setFontWeight('bold').setBackground('#9e1b32').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  for (var i = 1; i <= COLS.length; i++) sh.autoResizeColumn(i);
  return 'Sheet created with ' + COLS.length + ' columns.';
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) throw new Error('Sheet "' + SHEET_NAME + '" not found. Run setupSheet once.');
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function clean_(v, max) {
  var s = String(v == null ? '' : v).replace(/\r?\n/g, ' ').trim();
  return s.length > (max || 300) ? s.slice(0, max || 300) : s;
}

function refFormat_(ref) {
  return /^CT-\d{4}-\d{4,8}$/i.test(String(ref || '').trim());
}

function makeRef_(sh) {
  var existing = {};
  var last = sh.getLastRow();
  if (last > 1) {
    var vals = sh.getRange(2, 1, last - 1, 1).getValues();
    for (var i = 0; i < vals.length; i++) existing[String(vals[i][0]).toUpperCase()] = 1;
  }
  var ref;
  do {
    ref = 'CT-' + new Date().getFullYear() + '-' +
          String(Math.floor(100000 + Math.random() * 900000));
  } while (existing[ref]);
  return ref;
}

function findRow_(sh, ref) {
  ref = String(ref || '').trim().toUpperCase();
  var last = sh.getLastRow();
  if (last < 2) return -1;
  var vals = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]).trim().toUpperCase() === ref) return i + 2;
  }
  return -1;
}

function readRow_(sh, row) {
  var vals = sh.getRange(row, 1, 1, COLS.length).getValues()[0];
  var o = {};
  for (var i = 0; i < COLS.length; i++) o[COLS[i]] = vals[i];
  return o;
}

function writeCell_(sh, row, colName, value) {
  var idx = COLS.indexOf(colName);
  if (idx < 0) return;
  sh.getRange(row, idx + 1).setValue(value);
}

// Sheets turns "2027-02-01" into a Date, and JSON turns that Date into a UTC
// timestamp (2027-01-31T23:00:00.000Z) — one day off for the bot and ugly for
// the customer. Format every date in the script's own timezone instead.
function fmtDate_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime())) {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  }
  return v;
}

function publicStatus_(r) {
  return {
    ok: true,
    ref: r.Reference,
    created: r.Created ? new Date(r.Created).toISOString() : '',
    name: r.Name,
    service: r.Service,
    province: r.Province,
    office: r.Office,
    payment: String(r.Payment || 'PENDING').toUpperCase(),
    startRequested: String(r.StartRequested || '').toUpperCase() === 'YES',
    botStatus: String(r.BotStatus || 'IDLE').toUpperCase(),
    foundDate: r.FoundDate ? String(fmtDate_(r.FoundDate)) : '',
    foundTime: r.FoundTime ? String(r.FoundTime) : '',
    foundOffice: r.FoundOffice ? String(r.FoundOffice) : '',
    updated: r.UpdatedAt ? new Date(r.UpdatedAt).toISOString() : ''
  };
}

/* ---------------------------------------------------------------- actions */

function submit_(sh, b) {
  if (String(b.token || '') !== SITE_TOKEN) return { ok: false, error: 'token' };

  var name    = clean_(b.name, 80);
  var email   = clean_(b.email, 120);
  var phone   = clean_(b.phone, 40);
  if (!name || !email || !phone) return { ok: false, error: 'missing' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: 'email' };
  if (clean_(b.honeypot, 50)) return { ok: false, error: 'spam' };

  var ref = refFormat_(b.ref) ? String(b.ref).trim().toUpperCase() : '';
  // If the browser's proposed reference is already taken, make a fresh one
  // instead of returning somebody else's row.
  if (ref && findRow_(sh, ref) > 0) ref = '';
  if (!ref) ref = makeRef_(sh);

  var now = new Date();
  sh.appendRow([
    ref, now,
    name, email, phone, clean_(b.nationality, 40),
    clean_(b.docType, 12), clean_(b.docNumber, 30),
    clean_(b.service, 60), clean_(b.province, 60), clean_(b.office, 120),
    clean_(b.dateFrom, 20), clean_(b.dateTo, 20),
    clean_(b.address, 160), clean_(b.notes, 500),
    'PENDING', '', 'NO', 'IDLE',
    '', '', '', now,
    clean_(b.dob, 20)
  ]);

  // Documents ride along with the same request that wrote the row, so the
  // website only ever talks to this one endpoint.
  var mailed = false;
  try { mailed = sendDocs_(ref, b, b.files); } catch (err) {
    console.log('documents not mailed: ' + err);
  }
  return { ok: true, ref: ref, mailed: mailed };
}

/* ----------------------------------------------------------- documents --
 * The site used to post the files to a second service, which needed its own
 * one-time activation. The files now arrive here as base64 next to the text
 * fields and leave again as a single e-mail with attachments.
 * ------------------------------------------------------------------------ */
function sendDocs_(ref, b, files) {
  if (!files || !files.length) return false;

  var blobs = [], total = 0;
  for (var i = 0; i < files.length && blobs.length < 6; i++) {
    var f = files[i] || {};
    var data = String(f.data || '').replace(/^data:[^,]*,/, '');
    if (!data) continue;
    var bytes;
    try { bytes = Utilities.base64Decode(data); } catch (err) { continue; }
    total += bytes.length;
    if (total > 12 * 1024 * 1024) break; // Gmail caps an e-mail at 25 MB
    blobs.push(Utilities.newBlob(
      bytes,
      String(f.type || 'application/octet-stream'),
      String(f.name || ('document-' + (i + 1)))
    ));
  }
  if (!blobs.length) return false;

  var lines = [
    'Reference: ' + ref,
    'Name: ' + (b.name || ''),
    'Email: ' + (b.email || ''),
    'Phone: ' + (b.phone || ''),
    'Nationality: ' + (b.nationality || ''),
    'Document: ' + ((b.docType || '') + ' ' + (b.docNumber || '')).replace(/^\s+/, ''),
    'Service: ' + (b.service || ''),
    'Province: ' + (b.province || '') + (b.office ? ' / ' + b.office : ''),
    'Date of birth: ' + (b.dob || ''),
    'Preferred date: ' + (b.dateFrom || ''),
    'Address: ' + (b.address || ''),
    'Notes: ' + (b.notes || ''),
    '',
    'Sheet: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl()
  ];

  GmailApp.sendEmail(
    NOTIFY_EMAIL,
    'New Cita application - documents submitted (' + ref + ')',
    lines.join('\n'),
    { name: 'CitaBooking', attachments: blobs }
  );
  return true;
}

/* ------------------------------------------------------- one-off helpers */

// Run once after pasting this file: adds the DateOfBirth header to a sheet
// that was created before that column existed. Never clears anything.
function addDobColumn() {
  var sh = sheet_();
  sh.getRange(1, COLS.length)
    .setValue('DateOfBirth')
    .setFontWeight('bold').setBackground('#9e1b32').setFontColor('#ffffff');
  sh.autoResizeColumn(COLS.length);
  return 'DateOfBirth added at column ' + COLS.length;
}

// Run once to grant the Gmail permission and prove attachments work.
function testDocEmail() {
  var blob = Utilities.newBlob(
    'Document delivery from the CitaBooking backend is working.',
    'text/plain', 'cita-booking-test.txt'
  );
  GmailApp.sendEmail(
    NOTIFY_EMAIL,
    'CitaBooking - document delivery test',
    'Test e-mail from the Apps Script backend. The attachment proves documents can reach you without any third-party form service.',
    { name: 'CitaBooking', attachments: [blob] }
  );
  return 'Test e-mail sent to ' + NOTIFY_EMAIL;
}

function status_(sh, b) {
  var row = findRow_(sh, b.ref);
  if (row < 0) return { ok: false, error: 'notfound' };
  return publicStatus_(readRow_(sh, row));
}

function startStop_(sh, b, start) {
  var row = findRow_(sh, b.ref);
  if (row < 0) return { ok: false, error: 'notfound' };
  var r = readRow_(sh, row);

  if (start) {
    if (String(r.Payment || '').toUpperCase() !== 'APPROVED') {
      return { ok: false, error: 'payment' };
    }
    writeCell_(sh, row, 'StartRequested', 'YES');
    if (String(r.BotStatus || 'IDLE').toUpperCase() === 'IDLE' ||
        String(r.BotStatus || '').toUpperCase() === 'STOPPED') {
      writeCell_(sh, row, 'BotStatus', 'QUEUED');
    }
  } else {
    writeCell_(sh, row, 'StartRequested', 'NO');
    if (String(r.BotStatus || '').toUpperCase() !== 'FOUND') {
      writeCell_(sh, row, 'BotStatus', 'STOPPED');
    }
  }
  writeCell_(sh, row, 'UpdatedAt', new Date());
  return publicStatus_(readRow_(sh, row));
}

function admin_(sh, b, kind) {
  if (String(b.token || '') !== ADMIN_TOKEN) return { ok: false, error: 'token' };

  if (kind === 'list') {
    var last = sh.getLastRow();
    if (last < 2) return { ok: true, rows: [] };
    var vals = sh.getRange(2, 1, last - 1, COLS.length).getValues();
    var rows = vals.map(function (v) {
      var o = {};
      for (var i = 0; i < COLS.length; i++) o[COLS[i]] = fmtDate_(v[i]);
      return o;
    });
    return { ok: true, rows: rows };
  }

  var row = findRow_(sh, b.ref);
  if (row < 0) return { ok: false, error: 'notfound' };

  if (kind === 'approve') {
    writeCell_(sh, row, 'Payment', 'APPROVED');
    writeCell_(sh, row, 'PaidAt', new Date());
    writeCell_(sh, row, 'UpdatedAt', new Date());
    return publicStatus_(readRow_(sh, row));
  }

  // update — the bot writes its progress back here
  var allowed = {
    Payment: 1, StartRequested: 1, BotStatus: 1,
    FoundDate: 1, FoundTime: 1, FoundOffice: 1
  };
  for (var k in b) {
    if (allowed[k]) writeCell_(sh, row, k, clean_(b[k], 120));
  }
  writeCell_(sh, row, 'UpdatedAt', new Date());
  return publicStatus_(readRow_(sh, row));
}

/* --------------------------------------------------------------- web app */

function doPost(e) {
  try {
    var b = {};
    try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) {}
    if (!b || typeof b !== 'object') b = {};
    if (e && e.parameter) for (var k in e.parameter) if (b[k] === undefined) b[k] = e.parameter[k];

    var sh = sheet_();
    var action = String(b.action || '');

    if (action === 'submit')  return json_(submit_(sh, b));
    if (action === 'status')  return json_(status_(sh, b));
    if (action === 'start')   return json_(startStop_(sh, b, true));
    if (action === 'stop')    return json_(startStop_(sh, b, false));
    if (action === 'list')    return json_(admin_(sh, b, 'list'));
    if (action === 'approve') return json_(admin_(sh, b, 'approve'));
    if (action === 'update')  return json_(admin_(sh, b, 'update'));
    return json_({ ok: false, error: 'action' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  try {
    var b = (e && e.parameter) || {};
    if (String(b.action || '') === 'status') return json_(status_(sheet_(), b));
    return json_({ ok: true, service: 'CitaBooking', actions: ['submit', 'status', 'start', 'stop', 'list', 'approve', 'update'] });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}
