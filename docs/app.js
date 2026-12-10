(function () {
  'use strict';

  window.setLang();

  // ---------- File handling ----------
  // FormSubmit: max 6 files, 10 MB total per submission
  var input = document.getElementById('fileInput');
  var list = document.getElementById('fileList');
  var zone = document.getElementById('dropZone');
  var picked = [];
  var MAX_FILES = 6;
  var MAX_TOTAL = 10 * 1024 * 1024;
  var OK_EXT = ['pdf', 'jpg', 'jpeg', 'png', 'webp'];

  function ext(name) { return (name.split('.').pop() || '').toLowerCase(); }
  function fmtSize(b) {
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    return (b / 1048576).toFixed(1) + ' MB';
  }
  function totalSize() {
    return picked.reduce(function (s, f) { return s + f.size; }, 0);
  }

  function addFiles(fileList) {
    var arr = Array.prototype.slice.call(fileList || []);
    for (var i = 0; i < arr.length; i++) {
      var f = arr[i];
      if (picked.length >= MAX_FILES) { toast(t('f.err3'), true); break; }
      if (OK_EXT.indexOf(ext(f.name)) === -1) { toast(t('f.err5'), true); continue; }
      if (totalSize() + f.size > MAX_TOTAL) { toast(t('f.err6'), true); continue; }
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
      del.onclick = function (e) {
        e.preventDefault();
        picked.splice(i, 1);
        renderFiles();
      };
      li.appendChild(del);
      list.appendChild(li);
    });

    // Sync picked files back into the input so form submit sends exactly these
    try {
      var dt = new DataTransfer();
      picked.forEach(function (f) { dt.items.add(f); });
      input.files = dt.files;
    } catch (e) { /* older browser */ }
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

  // ---------- Office list ----------
  // Offices that handle TIE / NIE / huella / recogida (based on official directories)
  var OFFICES = {
    Barcelona: [
      'Rambla de Guipúscoa, 74 — huellas / NIE',
      'Carrer de Mallorca, 213 — recogida de TIE',
      'Via Laietana, 43',
      'Passeig de Sant Joan, 189',
      'Carrer de Múrcia, 42 — Sant Andreu',
      'Zona Franca — Carrer dels Motors, 40',
      "L'Hospitalet — Rambla de Justo Oliveras, 43",
      'Badalona — Av. dels Vents, 9-13',
      'Sant Boi — C. Riera Basté, 43',
      'Cornellà — Av. de Sant Ildefons',
      'El Prat — C. del Centre, 4',
      'Sabadell — C. Montseny, 137',
      'Granollers', 'Mataró', 'Manresa', 'Vic'
    ],
    Madrid: [
      'Madrid — Avda. de los Poblados, 51 (Aluche)',
      'Madrid — San Felipe, 7',
      'Madrid — Santa Engracia',
      'Alcalá de Henares', 'Alcobendas', 'Alcorcón', 'Aranjuez',
      'Arganda del Rey', 'Collado Villalba', 'Coslada', 'Fuenlabrada',
      'Getafe', 'Las Rozas', 'Leganés', 'Majadahonda', 'Móstoles',
      'Parla', 'Pozuelo de Alarcón', 'Rivas-Vaciamadrid',
      'Torrejón de Ardoz', 'Valdemoro'
    ]
  };

  var citySel = document.getElementById('citySelect');
  var officeSel = document.getElementById('officeSelect');
  var officeField = document.getElementById('officeField');
  var officeOtherField = document.getElementById('officeOtherField');

  function fillOffices(city) {
    var list = OFFICES[city] || [];
    officeSel.innerHTML = '<option value="">— Not sure, please assign —</option>';
    list.forEach(function (name) {
      var o = document.createElement('option');
      o.value = name;
      o.textContent = name;
      officeSel.appendChild(o);
    });
  }

  citySel.addEventListener('change', function () {
    var city = citySel.value;
    citySel.classList.remove('invalid');
    if (city === 'Other city') {
      officeField.hidden = true;
      officeOtherField.hidden = false;
      officeSel.innerHTML = '<option value="">— Not sure, please assign —</option>';
    } else {
      officeOtherField.hidden = true;
      officeField.hidden = false;
      fillOffices(city);
    }
  });

  // ---------- Submit ----------
  var form = document.getElementById('citaForm');
  var msg = document.getElementById('formMsg');
  var btn = document.getElementById('submitBtn');

  form.addEventListener('submit', function (e) {
    msg.hidden = true;
    msg.className = 'form-msg';

    var required = ['Full name', 'Email', 'Phone', 'Service', 'City'];
    var bad = null;
    required.forEach(function (n) {
      var el = form.elements[n];
      if (!el) return;
      var empty = !el.value || !el.value.trim();
      var invalid = n === 'Email' && el.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value);
      if (el.classList) el.classList.toggle('invalid', empty || invalid);
      if ((empty || invalid) && !bad) bad = el;
    });
    if (bad) { e.preventDefault(); bad.focus(); showErr(t('f.err1')); return; }

    if (!document.getElementById('consent').checked) {
      e.preventDefault(); showErr(t('f.agree')); return;
    }
    if (!picked.length) { e.preventDefault(); showErr(t('f.err2')); return; }

    if (!input.files || !input.files.length) {
      e.preventDefault(); showErr(t('f.err2')); return;
    }

    btn.disabled = true;
    btn.innerHTML = '<span class="spin"></span> ' + t('f.sending');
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
