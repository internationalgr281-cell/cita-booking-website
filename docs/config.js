/* ==========================================================================
   CitaBooking — site configuration
   --------------------------------------------------------------------------
   Edit THIS ONE FILE to set up the whole system.

   1. sheetUrl   → the Google Apps Script Web App URL (ends with /exec).
                   Leave it empty ('') and the site keeps working exactly as
                   before, only without the sheet / client panel.
   2. siteToken  → must be the same word you put in SITE_TOKEN in Code.gs.
   3. payment    → the numbers customers will send money to. They are shown
                   on the thank-you page and in the client panel.
   ========================================================================== */

window.CITA_CONFIG = {

  // Paste your Apps Script Web App URL here, e.g.
  // 'https://script.google.com/macros/s/AKfycb...../exec'
  sheetUrl: 'https://script.google.com/macros/s/AKfycby5NVkupWWLVebm08mtcjnAujxDl7kUML8PerYHRbFwTsaKoD_rFvBtzIsGHdIeDSwd/exec',

  // Must match SITE_TOKEN in Code.gs
  siteToken: 'citasite-2026-gr',

  payment: {
    currency: 'BDT',

    bKash: {
      label: 'bKash (Personal)',
      number: '01XXXXXXXXX',
      type: 'Send Money'
    },

    nagad: {
      label: 'Nagad (Personal)',
      number: '01XXXXXXXXX',
      type: 'Send Money'
    },

    bank: {
      label: 'Bank transfer',
      bankName: 'Bank name here',
      accountName: 'Account holder name here',
      accountNumber: '0000 0000 0000',
      routing: '000000000',
      branch: 'Branch name here'
    },

    // Shown next to the payment details.
    note: 'After sending the money, put your reference number in the payment "Reference / description" field, or send the screenshot to us on WhatsApp.',
    whatsapp: '+8801601791122'
  }
};
