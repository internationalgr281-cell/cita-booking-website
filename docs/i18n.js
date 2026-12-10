window.I18N = {
  en: {
    'nav.services': 'Services', 'nav.how': 'How it works',
    'nav.form': 'Submit documents', 'nav.faq': 'FAQ',
    'hero.pill': '🇪🇸 All kinds of Spain cita booking',
    'hero.title': 'Submit your documents,<br>we will book the cita',
    'hero.sub': 'For NIE/TIE appointment, Cita para huella and Certificado/Padrón — upload your documents on our site. We verify them and book the cita for you.',
    'hero.cta': 'Submit documents', 'hero.cta2': 'How it works',
    'hero.t1': '✓ Documents safe & confidential', 'hero.t2': '✓ Fast verification', 'hero.t3': '✓ Email confirmation',
    'hc.s1': 'Service', 'hc.s2': 'Location', 'hc.s3': 'Date', 'hc.s4': 'Status',
    'hc.note': '500+ cita booked successfully in the last 30 days',
    'svc.title': 'Our services', 'svc.sub': 'Every cita you need in Spain, in one place',
    'svc.1.t': 'NIE / TIE Appointment',
    'svc.1.d': 'Cita booking for NIE number or TIE card. First-time TIE application and renewal — both.',
    'svc.2.t': 'Cita para Huella',
    'svc.2.d': 'Fingerprint (huella) cita booking required to produce your TIE card.',
    'svc.3.t': 'Certificado / Padrón',
    'svc.3.d': 'Cita booking for Empadronamiento certificate and other certificates.',
    'how.title': 'How it works', 'how.sub': 'Just 3 easy steps',
    'how.1.t': 'Fill the form', 'how.1.d': 'Submit your personal details and required documents on our site.',
    'how.2.t': 'We verify', 'how.2.d': 'We check your documents and confirm the required information.',
    'how.3.t': 'Cita booked', 'how.3.d': 'We book the cita for you and inform you by email or phone.',
    'form.title': 'Submit your documents',
    'form.sub': 'Give correct information. After submitting you will receive a confirmation and we will contact you by email or phone.',
    'form.r1': 'Passport photo / scan', 'form.r2': 'NIE / TIE card (if any)',
    'form.r3': 'Empadronamiento certificate (if any)', 'form.r4': 'Maximum 6 files, 10 MB total',
    'form.r5': 'Accepted formats: PDF, JPG, PNG, WEBP',
    'form.privacy': '🔒 Your documents are used only for your cita booking.',
    'f.name': 'Full name (as in passport) *', 'f.email': 'Email *', 'f.phone': 'Phone / WhatsApp *',
    'f.dob': 'Date of birth', 'f.nat': 'Nationality', 'f.pass': 'Passport number',
    'f.nie': 'NIE / TIE number (if any)', 'f.service': 'Which service do you need? *',
    'f.province': 'Province *', 'f.city': 'City *',
    'f.provinceOther': 'Province / city / office name',
    'f.office': 'Office / Comisaría (optional)', 'f.date': 'Preferred date', 'f.addr': 'Address (in Spain)',
    'f.notes': 'Additional notes', 'f.files': 'Upload documents * (max 6, 10 MB total)',
    'f.pick': 'Select files or drag them here',
    'f.consent': 'I confirm the information and documents are correct and may be used for my cita booking. *',
    'f.submit': 'Submit', 'f.sending': 'Sending...',
    'f.note': 'After submitting you will get a confirmation email — please confirm it.',
    'f.err1': 'Please fill all required fields.',
    'f.err2': 'Please upload at least one document.',
    'f.err3': 'Maximum 6 files allowed.',
    'f.err4': 'Each file must be under 8 MB.',
    'f.err5': 'Only PDF, JPG, PNG or WEBP files are allowed.',
    'f.err6': 'All files together must be under 10 MB.',
    'f.agree': 'Please accept the consent checkbox.',
    'faq.title': 'FAQ',
    'faq.q1': 'What happens after I submit documents?',
    'faq.a1': 'You will receive a confirmation right away. We verify the documents and book the cita, then we inform you by email or phone.',
    'faq.q2': 'How long does it take?',
    'faq.a2': 'If documents are correct, work usually starts within 1–2 business days. Getting a cita depends on the Spanish official website.',
    'faq.q3': 'Are my documents safe?',
    'faq.a3': 'Yes. Documents are used only for your cita booking and kept confidential.',
    'faq.q4': 'How about payment?',
    'faq.a4': 'Submitting documents is completely free. Any booking fee will be told to you later.',
    'foot.about': 'Document collection centre for Spain NIE/TIE, huella and certificado cita booking.',
    'foot.links': 'Links', 'foot.l1': 'Services', 'foot.l2': 'Submit documents', 'foot.l3': 'FAQ',
    'foot.contact': 'Contact',
    'st.title': 'Your cita status', 'st.sub': 'Check with your reference number where it stands',
    'st.ph': 'e.g. CT-2026-123456', 'st.btn': 'Search',
    'st.s1': 'New submission', 'st.s2': 'Under review', 'st.s3': 'Cita booked',
    'st.s4': 'Completed', 'st.s5': 'Rejected',
    'st.found': 'Reference found', 'st.err': 'Reference number not found. Please check it carefully.',
    'st.subdate': 'Submitted on', 'st.upd': 'Last updated', 'st.service': 'Service'
  }
};

window.SERVICE_LABELS = {
  nie_tie: { en: 'NIE / TIE Appointment' },
  huella: { en: 'Cita para Huella' },
  certificado: { en: 'Certificado / Padrón' }
};

window.STATUS_LABEL_KEY = {
  new: 'st.s1', reviewing: 'st.s2', booked: 'st.s3', done: 'st.s4', rejected: 'st.s5'
};

window.setLang = function () {
  window.CURRENT_LANG = 'en';
  document.documentElement.lang = 'en';
  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    var val = window.I18N.en[el.getAttribute('data-i18n')];
    if (val != null) el.innerHTML = val;
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
    var val = window.I18N.en[el.getAttribute('data-i18n-ph')];
    if (val != null) el.setAttribute('placeholder', val);
  });
  window.dispatchEvent(new CustomEvent('langchange', { detail: { lang: 'en' } }));
};

window.t = function (key) {
  return window.I18N.en[key] || key;
};
