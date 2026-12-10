(function () {
  'use strict';

  var STATUS = {
    new: 'New', reviewing: 'Under review', booked: 'Booked',
    done: 'Completed', rejected: 'Rejected'
  };
  var SERVICE = {
    nie_tie: 'NIE / TIE Appointment',
    huella: 'Cita para Huella',
    certificado: 'Certificado / Padrón'
  };

  var $ = function (id) { return document.getElementById(id); };
  var loginView = $('loginView'), dashView = $('dashView');
  var currentList = [];

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtSize(b) {
    if (!b) return '0 B';
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    return (b / 1048576).toFixed(1) + ' MB';
  }
  function fmtDate(s) {
    if (!s) return '-';
    var d = new Date(s.replace(' ', 'T') + (s.includes('Z') ? '' : 'Z'));
    if (isNaN(d)) return s;
    return d.toLocaleString();
  }
  function toast(text, isErr) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var d = document.createElement('div');
    d.className = 'toast' + (isErr ? ' err' : '');
    d.textContent = text;
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 3500);
  }

  function api(url, opts) {
    return fetch(url, opts).then(function (r) {
      if (r.status === 401) { showLogin(); throw new Error('unauthorized'); }
      return r.json().then(function (d) { return { status: r.status, data: d }; });
    });
  }

  // ---------- auth ----------
  function showLogin() { dashView.hidden = true; loginView.hidden = false; }
  function showDash() { loginView.hidden = true; dashView.hidden = false; loadAll(); }

  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('loginErr');
    err.hidden = true;
    var btn = e.target.querySelector('button');
    btn.disabled = true;
    btn.innerHTML = '<span class="spin"></span> Signing in…';

    api('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: $('pw').value })
    }).then(function (res) {
      if (res.status === 200) { $('pw').value = ''; showDash(); }
      else { err.textContent = res.data.error || 'Login failed'; err.hidden = false; }
    }).catch(function () {
      err.textContent = 'Network error'; err.hidden = false;
    }).finally(function () {
      btn.disabled = false; btn.textContent = 'Sign in';
    });
  });

  $('logoutBtn').addEventListener('click', function () {
    api('/api/admin/logout', { method: 'POST' }).finally(showLogin);
  });

  // ---------- data ----------
  function loadAll() {
    loadStats();
    loadList();
  }

  function loadStats() {
    api('/api/admin/stats').then(function (res) {
      if (res.status !== 200) return;
      var s = res.data;
      $('stTotal').textContent = s.total;
      $('stNew').textContent = s.byStatus.new;
      $('stReviewing').textContent = s.byStatus.reviewing;
      $('stBooked').textContent = s.byStatus.booked;
      $('stDone').textContent = s.byStatus.done;
    }).catch(function () {});
  }

  var searchTimer;
  function loadList() {
    var q = $('search').value.trim();
    var st = $('filter').value;
    var url = '/api/admin/submissions?';
    if (q) url += 'q=' + encodeURIComponent(q) + '&';
    if (st) url += 'status=' + encodeURIComponent(st);

    api(url).then(function (res) {
      if (res.status !== 200) return;
      currentList = res.data.items || [];
      renderRows(currentList);
    }).catch(function () {});
  }

  $('search').addEventListener('input', function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadList, 300);
  });
  $('filter').addEventListener('change', loadList);
  $('refreshBtn').addEventListener('click', function () { loadAll(); toast('Refreshed'); });

  function renderRows(items) {
    var tb = $('rows');
    if (!items.length) {
      tb.innerHTML = '<tr><td colspan="7" class="empty">No submissions found</td></tr>';
      return;
    }
    tb.innerHTML = items.map(function (s) {
      return '<tr data-id="' + s.id + '">' +
        '<td class="mono">' + esc(s.ref) + '</td>' +
        '<td><b>' + esc(s.name) + '</b></td>' +
        '<td>' + esc(SERVICE[s.service] || s.service) + '</td>' +
        '<td class="muted">' + esc(s.email) + '<br>' + esc(s.phone) + '</td>' +
        '<td>' + (s.documents ? s.documents.length : 0) + '</td>' +
        '<td><span class="badge ' + esc(s.status) + '">' + esc(STATUS[s.status] || s.status) + '</span></td>' +
        '<td class="muted">' + esc(fmtDate(s.created_at)) + '</td>' +
      '</tr>';
    }).join('');

    tb.querySelectorAll('tr[data-id]').forEach(function (tr) {
      tr.addEventListener('click', function () { openDetail(Number(tr.dataset.id)); });
    });
  }

  // ---------- detail modal ----------
  function openDetail(id) {
    api('/api/admin/submissions/' + id).then(function (res) {
      if (res.status !== 200) { toast('Not found', true); return; }
      renderModal(res.data);
    }).catch(function () { toast('Network error', true); });
  }

  function renderModal(s) {
    var docs = (s.documents || []).map(function (d) {
      var icon = /\.pdf$/i.test(d.original_name) ? '📕' : '🖼️';
      return '<div class="doc">' +
        '<span class="ico">' + icon + '</span>' +
        '<span class="dn"><b title="' + esc(d.original_name) + '">' + esc(d.original_name) + '</b>' +
        '<span>' + fmtSize(d.size) + '</span></span>' +
        '<a href="/api/admin/documents/' + d.id + '" target="_blank">View</a>' +
      '</div>';
    }).join('') || '<p class="muted">No documents</p>';

    var chips = Object.keys(STATUS).map(function (k) {
      return '<button class="chip' + (s.status === k ? ' on' : '') + '" data-st="' + k + '">' +
        esc(STATUS[k]) + '</button>';
    }).join('');

    var html =
      '<div class="overlay" id="ovl">' +
        '<div class="modal">' +
          '<div class="modal-head">' +
            '<h2><span class="mono">' + esc(s.ref) + '</span>' +
            '<span class="badge ' + esc(s.status) + '">' + esc(STATUS[s.status]) + '</span></h2>' +
            '<button class="x" id="closeModal">×</button>' +
          '</div>' +
          '<div class="modal-body">' +
            '<div class="detail-grid">' +
              fld('Full name', s.name) + fld('Email', s.email) +
              fld('Phone', s.phone) + fld('Date of birth', s.dob) +
              fld('Nationality', s.nationality) + fld('Passport no', s.passport_no) +
              fld('NIE / TIE no', s.nie_no) + fld('Service', SERVICE[s.service] || s.service) +
              fld('Office / City', s.office_city) + fld('Preferred date', s.preferred_date) +
              fld('Address', s.address, true) +
              fld('Customer notes', s.notes || '—', true) +
              fld('Submitted', fmtDate(s.created_at)) + fld('Updated', fmtDate(s.updated_at)) +
            '</div>' +

            '<h3 style="font-size:15px;margin:24px 0 4px;text-transform:uppercase;letter-spacing:.5px;color:#6b7280">Documents (' + (s.documents || []).length + ')</h3>' +
            '<div class="docs">' + docs + '</div>' +

            '<div class="status-editor">' +
              '<h3>Update status</h3>' +
              '<div class="chip-row" id="chipRow">' + chips + '</div>' +
              '<textarea id="adminNote" placeholder="Internal note / message to customer (optional)">' + esc(s.admin_note || '') + '</textarea>' +
              '<div class="modal-foot">' +
                '<button class="btn btn-ghost btn-sm" id="cancelBtn">Cancel</button>' +
                '<button class="btn btn-primary btn-sm" id="saveBtn">Save changes</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var root = $('modalRoot');
    root.innerHTML = html;
    var ovl = $('ovl');
    var chosen = s.status;

    function close() { root.innerHTML = ''; }
    $('closeModal').onclick = close;
    $('cancelBtn').onclick = close;
    ovl.addEventListener('click', function (e) { if (e.target === ovl) close(); });
    document.addEventListener('keydown', function esc2(e) {
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc2); }
    });

    $('chipRow').querySelectorAll('.chip').forEach(function (c) {
      c.onclick = function () {
        chosen = c.dataset.st;
        $('chipRow').querySelectorAll('.chip').forEach(function (x) { x.classList.remove('on'); });
        c.classList.add('on');
      };
    });

    $('saveBtn').onclick = function () {
      var btn = this;
      btn.disabled = true;
      btn.innerHTML = '<span class="spin"></span> Saving…';
      api('/api/admin/submissions/' + s.id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: chosen, admin_note: $('adminNote').value })
      }).then(function (res) {
        if (res.status === 200) {
          toast('Saved ✓');
          close();
          loadAll();
        } else {
          toast(res.data.error || 'Failed', true);
        }
      }).catch(function () { toast('Network error', true); })
        .finally(function () { btn.disabled = false; btn.textContent = 'Save changes'; });
    };
  }

  function fld(k, v, wide) {
    return '<div' + (wide ? ' class="wide"' : '') + '>' +
      '<div class="k">' + esc(k) + '</div>' +
      '<div class="v">' + esc(v || '—') + '</div></div>';
  }

  // ---------- boot ----------
  api('/api/admin/session').then(function (res) {
    if (res.data && res.data.auth) showDash(); else showLogin();
  }).catch(showLogin);
})();
