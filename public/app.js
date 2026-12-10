(function () {
  'use strict';

  // ---------- Language ----------
  var saved = 'bn';
  try { saved = localStorage.getItem('cita_lang') || 'bn'; } catch (e) {}
  window.setLang(saved);

  document.querySelectorAll('.lang-btn').forEach(function (b) {
    b.addEventListener('click', function () { window.setLang(b.dataset.lang); });
  });

  // ---------- File handling ----------
  var input = document.getElementById('fileInput');
  var list = document.getElementById('fileList');
  var zone = document.getElementById('dropZone');
  var picked = [];
  var MAX_FILES = 12;
  var MAX_SIZE = 8 * 1024 * 1024;
  var OK_EXT = ['pdf', 'jpg', 'jpeg', 'png', 'webp'];

  function ext(name) { return (name.split('.').pop() || '').toLowerCase(); }
  function fmtSize(b) {
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    return (b / 1048576).toFixed(1) + ' MB';
  }

  function addFiles(fileList) {
    var arr = Array.prototype.slice.call(fileList || []);
    for (var i = 0; i < arr.length; i++) {
      var f = arr[i];
      if (picked.length >= MAX_FILES) { toast(window.t('f.err3'), true); break; }
      if (OK_EXT.indexOf(ext(f.name)) === -1) { toast(window.t('f.err4'), true); continue; }
      if (f.size > MAX_SIZE) { toast(window.t('f.err4'), true); continue; }
      var dup = picked.some(function (p) { return p.name === f.name && p.size === f.size; });
      if (!dup) picked.push(f);
    }
    renderFiles();
  }

  function renderFiles() {
    list.innerHTML = '';
    picked.forEach(function (f, i) {
      var li = document.createElement('li');
      li.innerHTML =
        '<span class="ok">📄</span>' +
        '<span class="fname"></span>' +
        '<span class="fsize">' + fmtSize(f.size) + '</span>';
      li.querySelector('.fname').textContent = f.name;
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'fdel';
      del.textContent = '×';
      del.title = 'Remove';
      del.onclick = function () { picked.splice(i, 1); renderFiles(); };
      li.appendChild(del);
      list.appendChild(li);
    });
    input.value = '';
  }

  input.addEventListener('change', function () { addFiles(input.files); });

  ['dragenter', 'dragover'].forEach(function (ev) {
    zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add('drag'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove('drag'); });
  });
  zone.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
  });

  // ---------- Toast ----------
  function toast(msg, isErr) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var d = document.createElement('div');
    d.className = 'toast' + (isErr ? ' err' : '');
    d.textContent = msg;
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 4200);
  }

  // ---------- Submit ----------
  var form = document.getElementById('citaForm');
  var msg = document.getElementById('formMsg');
  var btn = document.getElementById('submitBtn');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    msg.hidden = true;
    msg.className = 'form-msg';

    var required = ['name', 'email', 'phone', 'service'];
    var bad = null;
    required.forEach(function (n) {
      var el = form.elements[n];
      var empty = !el.value || !el.value.trim();
      var invalid = n === 'email' && el.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value);
      el.classList.toggle('invalid', empty || invalid);
      if ((empty || invalid) && !bad) bad = el;
    });
    if (bad) { bad.focus(); showErr(window.t('f.err1')); return; }

    if (!document.getElementById('consent').checked) { showErr(window.t('f.agree')); return; }
    if (!picked.length) { showErr(window.t('f.err2')); return; }

    var fd = new FormData(form);
    fd.delete('documents');
    fd.delete('consent');
    picked.forEach(function (f) { fd.append('documents', f); });

    btn.disabled = true;
    btn.innerHTML = '<span class="spin"></span> ' + window.t('f.sending');

    fetch('/api/submissions', { method: 'POST', body: fd })
      .then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (res) {
        if (res.s === 201 && res.d.ok) {
          msg.className = 'form-msg ok';
          msg.innerHTML = window.t('f.ok') + '<br><span class="ref">' + res.d.ref + '</span><br>' +
            '<small>' + window.t('f.oksub') + '</small>';
          msg.hidden = false;
          form.reset();
          picked = [];
          renderFiles();
          document.querySelectorAll('.invalid').forEach(function (el) { el.classList.remove('invalid'); });
          msg.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          showErr(res.d.error || window.t('f.err1'));
        }
      })
      .catch(function () { showErr('Network error. Please try again.'); })
      .finally(function () {
        btn.disabled = false;
        btn.textContent = window.t('f.submit');
      });
  });

  function showErr(text) {
    msg.className = 'form-msg err';
    msg.textContent = text;
    msg.hidden = false;
  }

  form.addEventListener('input', function (e) {
    if (e.target.classList) e.target.classList.remove('invalid');
  });
})();
