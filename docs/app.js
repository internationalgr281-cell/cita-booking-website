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

  // ---------- Province / Office ----------
  // Offices that handle TIE / NIE / huella / recogida (from official cita previa directories)
  var PROVINCES = {
    Barcelona: [
      'Barcelona — Rambla de Guipúscoa, 74 (huellas / NIE)',
      'Barcelona — Carrer de Mallorca, 213 (recogida de TIE)',
      'Barcelona — Via Laietana, 43',
      'Barcelona — Passeig de Sant Joan, 189',
      'Barcelona — Carrer de Múrcia, 42 (Sant Andreu)',
      'Barcelona — Zona Franca, Carrer dels Motors, 40',
      "L'Hospitalet de Llobregat — Rambla de Justo Oliveras, 43",
      'Badalona — Av. dels Vents, 9-13',
      'Sant Boi de Llobregat — Carrer Riera Basté, 43',
      'Cornellà de Llobregat — Av. de Sant Ildefons',
      'El Prat de Llobregat — Carrer del Centre, 4',
      'Viladecans — Carrer Ballester, 8',
      'Sant Feliu de Llobregat — comisaría local',
      'Sabadell — Carrer Montseny, 137',
      'Terrassa — comisaría local',
      'Mataró — comisaría local',
      'Granollers — comisaría local',
      'Santa Coloma de Gramenet — comisaría local',
      'Sant Adrià de Besòs — comisaría local',
      'Manresa — Carrer Soler i March, 5',
      'Vic — Carrer Bisbe Morgades, 4'
    ],
    Madrid: [
      'Madrid — Avda. de los Poblados, 51 (Aluche)',
      'Madrid — San Felipe, 7',
      'Madrid — Santa Engracia',
      'Alcalá de Henares — comisaría local',
      'Alcobendas — comisaría local',
      'Alcorcón — comisaría local',
      'Aranjuez — Avda. Príncipe, 40',
      'Arganda del Rey — Av. Mediterráneo, 7',
      'Collado Villalba — San Fernando, 27',
      'Coslada — Guadalquivir, 16',
      'Fuenlabrada — Calle de los Ángeles, 9',
      'Getafe — Calle Churruca, 6',
      'Las Rozas de Madrid — José Echegaray, 10',
      'Leganés — Avda. de la Universidad, 27',
      'Majadahonda — Ctra. Villanueva del Pardillo, 3',
      'Móstoles — Granada, 9',
      'Parla — Avda. Juan Carlos I, 2',
      'Pozuelo de Alarcón — Camino de las Huertas, 36',
      'Rivas-Vaciamadrid — José Hierro, 82',
      'Torrejón de Ardoz — Hilados, 15',
      'Valdemoro — Avda. de España, 97',
      'Colmenar Viejo — comisaría local',
      'San Sebastián de los Reyes — comisaría local',
      'San Lorenzo de El Escorial — comisaría local',
      'Navalcarnero — comisaría local',
      'Ciempozuelos — comisaría local'
    ]
  };

  var provinceSel = document.getElementById('provinceSelect');
  var officeField = document.getElementById('officeField');
  var officeSel = document.getElementById('officeSelect');
  var provOtherField = document.getElementById('provinceOtherField');
  var provOtherInput = document.getElementById('provinceOther');

  var PLACEHOLDER_OFFICE = '<option value="">— Not sure, please assign —</option>';

  function fillSelect(sel, items, placeholder) {
    sel.innerHTML = placeholder;
    items.forEach(function (name) {
      var o = document.createElement('option');
      o.value = name;
      o.textContent = name;
      sel.appendChild(o);
    });
  }

  provinceSel.addEventListener('change', function () {
    var p = provinceSel.value;
    provinceSel.classList.remove('invalid');
    provOtherInput.value = '';
    if (!p) {
      officeField.hidden = true;
      provOtherField.hidden = true;
      fillSelect(officeSel, [], PLACEHOLDER_OFFICE);
      return;
    }
    if (p === 'Other province') {
      officeField.hidden = true;
      provOtherField.hidden = false;
      fillSelect(officeSel, [], PLACEHOLDER_OFFICE);
      return;
    }
    provOtherField.hidden = true;
    fillSelect(officeSel, PROVINCES[p] || [], PLACEHOLDER_OFFICE);
    officeField.hidden = false;
  });

  // ---------- Service-dependent fields ----------
  // "Cita para Huella" only needs seven things: NIE, name, province, e-mail,
  // nationality, phone and date of birth. The rest would only be noise for a
  // fingerprint appointment, so they are hidden (and never validated) for it.
  var HUELLA_HIDE = ['fldPassport', 'fldDate', 'fldAddress', 'fldNotes'];
  var serviceSel = document.querySelector('select[name="Service"]');

  function applyServiceFields() {
    var huella = !!serviceSel && serviceSel.value === 'Cita para Huella';
    HUELLA_HIDE.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.hidden = huella;
    });
  }
  if (serviceSel) {
    serviceSel.addEventListener('change', applyServiceFields);
    applyServiceFields();
  }

  // ---------- Reference number + Google Sheet ----------
  // The form still posts to FormSubmit (which e-mails the documents to us),
  // but before that we also write the text details into the Google Sheet so
  // the customer gets a reference number they can track and start later.
  var CCFG = window.CITA_CONFIG || {};

  function cfgVal(name) {
    var el = form.elements[name];
    return el && el.value ? String(el.value).trim() : '';
  }

  function makeRef() {
    return 'CT-' + new Date().getFullYear() + '-' +
      String(Math.floor(100000 + Math.random() * 900000));
  }

  function buildPayload(ref) {
    var nie = cfgVal('NIE/TIE number');
    var pass = cfgVal('Passport number');
    var prov = provinceSel.value;
    if (prov === 'Other province') prov = provOtherInput.value.trim() || 'Other province';

    return {
      action: 'submit',
      token: CCFG.siteToken || '',
      ref: ref,
      honeypot: (form.elements['_honey'] && form.elements['_honey'].value) || '',
      name: cfgVal('Full name'),
      email: cfgVal('Email'),
      phone: cfgVal('Phone'),
      nationality: cfgVal('Nationality'),
      dob: cfgVal('Date of birth'),
      docType: nie ? 'NIE' : (pass ? 'PASAPORTE' : ''),
      docNumber: nie || pass,
      service: cfgVal('Service'),
      province: prov,
      office: officeSel.value || '',
      dateFrom: cfgVal('Preferred date'),
      dateTo: '',
      address: cfgVal('Address'),
      notes: cfgVal('Notes')
    };
  }

  function sheetCall(payload, timeoutMs) {
    if (!CCFG.sheetUrl) return Promise.resolve(null);
    var ctrl = window.AbortController ? new AbortController() : null;
    var done = false;
    var timer = setTimeout(function () { if (!done && ctrl) ctrl.abort(); }, timeoutMs || 7000);
    return fetch(CCFG.sheetUrl, {
      method: 'POST',
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.json(); })
      .then(function (j) { done = true; clearTimeout(timer); return j || null; })
      .catch(function () { done = true; clearTimeout(timer); return null; });
  }

  // Documents travel with the same request that writes the row: base64 in the
  // JSON body, decoded again by Apps Script and e-mailed to us from there.
  // One endpoint, no second service and no activation step.
  function readDocs() {
    var files = picked.slice(0, MAX_FILES);
    if (!files.length) return Promise.resolve([]);
    return Promise.all(files.map(function (f) {
      return new Promise(function (resolve) {
        var fr = new FileReader();
        fr.onload = function () {
          var s = String(fr.result || '');
          resolve({
            name: f.name,
            type: f.type || 'application/octet-stream',
            data: s.slice(s.indexOf(',') + 1)
          });
        };
        fr.onerror = function () { resolve(null); };
        fr.readAsDataURL(f);
      });
    })).then(function (arr) { return arr.filter(Boolean); });
  }

  function saveToSheet(withDocs) {
    // The customer always gets a reference number, even if the sheet call
    // fails — otherwise they would have nothing to quote to us.
    var ref = makeRef();
    if (!CCFG.sheetUrl) return Promise.resolve(ref);
    return (withDocs ? readDocs() : Promise.resolve([])).then(function (files) {
      var payload = buildPayload(ref);
      payload.files = files;
      var wait = files.length ? 45000 : 7000;
      return sheetCall(payload, wait).then(function (j) {
        if (j && j.ok && j.ref) return j.ref;
        // Never retry a request that carried documents: a lost response must
        // not turn into two copies of the same e-mail.
        if (files.length) return ref;
        return sheetCall(payload, wait).then(function (j2) {
          return (j2 && j2.ok && j2.ref) ? j2.ref : ref;
        });
      });
    });
  }

  function applyRef(ref) {
    if (!ref) return;
    var f = document.getElementById('refField');
    if (f) f.value = ref;
    var n = document.getElementById('nextField');
    if (n) n.value = 'thanks.html?ref=' + encodeURIComponent(ref);
    try { sessionStorage.setItem('cita_ref', ref); } catch (e) {}
  }

  // ---------- Submit ----------
  var form = document.getElementById('citaForm');
  var msg = document.getElementById('formMsg');
  var btn = document.getElementById('submitBtn');

  form.addEventListener('submit', function (e) {
    msg.hidden = true;
    msg.className = 'form-msg';

    var required = ['Full name', 'Email', 'Phone', 'Service', 'Province'];
    var bad = null;
    required.forEach(function (n) {
      var el = form.elements[n];
      if (!el) return;
      var empty = !el.value || !el.value.trim();
      var invalid = n === 'Email' && el.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value);
      if (el.classList) el.classList.toggle('invalid', empty || invalid);
      if ((empty || invalid) && !bad) bad = el;
    });

    // "Other province" needs the free-text field
    var prov = provinceSel.value;
    if (prov === 'Other province') {
      if (!provOtherInput.value.trim()) {
        provOtherInput.classList.add('invalid');
        if (!bad) bad = provOtherInput;
      }
    }

    if (bad) { e.preventDefault(); bad.focus(); showErr(t('f.err1')); return; }

    if (!document.getElementById('consent').checked) {
      e.preventDefault(); showErr(t('f.agree')); return;
    }

    // Documents are optional — the form submits with or without attachments.

    btn.disabled = true;
    btn.innerHTML = '<span class="spin"></span> ' + t('f.sending');

    // Write the details and the documents to the Apps Script backend, which
    // stores the row and e-mails the files to us. FormSubmit is no longer
    // involved, so there is nothing to activate.
    saveToSheet(true).then(function (ref) {
      applyRef(ref);
      if (CCFG.sheetUrl) {
        window.location.href = 'thanks.html?ref=' + encodeURIComponent(ref);
      } else {
        form.submit();
      }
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
