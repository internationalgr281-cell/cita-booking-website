# সেটআপ নির্দেশনা — Google Sheet + Client Panel

এই ফাইলটা শুধু আপনার জন্য। ওয়েবসাইটের কোনো অংশে এটা দেখা যাবে না।

সারসংক্ষেপ: কাস্টমার সাইটে ডকুমেন্ট জমা দিলে → **reference number** পাবে →
টাকা দিলে → আপনি Sheet-এ এক cell `APPROVED` করবেন → কাস্টমারের প্যানেলে
**▶ Start** বোতাম আসবে → সে চাপলেই আপনার কম্পিউটারে bot খোঁজা শুরু করবে।

---

## ধাপ ১ — Google Sheet বানান (২ মিনিট)

1. [sheets.new](https://sheets.new) খুলে নতুন Sheet তৈরি করুন।
2. উপরের মেনুতে: **Extensions → Apps Script**
3. যা কিছু আছে মুছে ফেলে পুরো ফাইলটা পেস্ট করুন:
   **`apps-script/Code.gs`** (এই repository-তে আছে)
4. সেভ করুন (Ctrl+S)।

## ধাপ ২ — দুইটা secret word বদলান (১ মিনিট)

`Code.gs`-এর এই দুই লাইন নিজের word দিয়ে বদলান:

```javascript
var SITE_TOKEN  = 'CHANGE_THIS_SITE_TOKEN';    // ← যেকোনো একটা শব্দ লিখুন
var ADMIN_TOKEN = 'CHANGE_THIS_ADMIN_TOKEN';   // ← আরেকটা আলাদা শব্দ লিখুন
```

- `SITE_TOKEN` পরে ওয়েবসাইটের `docs/config.js`-এ একই মতো লিখতে হবে।
- `ADMIN_TOKEN` **কখনোই ওয়েবসাইটে লিখবেন না** — শুধু আপনার নিজের কম্পিউটারে থাকবে।

## ধাপ ৩ — header row তৈরি করুন (১ মিনিট)

Apps Script editor-এর উপরের বাঁ পাশে function dropdown থেকে **`setupSheet`** বেছে নিন,
তারপর **Run** চাপুন।

- প্রথমবার একটা authorization popup আসবে → **Review permissions → your account →
  Advanced → Go to project (unsafe) → Allow**।
  (এটা Google-এর নিজের নিরাপত্তা ধাপ — আপনার নিজের script, কিছু ভুল নয়।)
- শেষ হলে Sheet-এ লাল রঙের header row দেখা যাবে।

## ধাপ ৪ — Web App হিসেবে Deploy করুন (২ মিনিট)

Apps Script editor-এর উপরের ডান পাশে:

**Deploy → New deployment → ⚙ (gear icon) → Web app**

| ঘর | যা বাছবেন |
|---|---|
| Description | `CitaBooking API` |
| Execute as | **Me** |
| Who has access | **Anyone** |

**Deploy** চাপুন → একটা URL পাবেন যেটা এভাবে শেষ হয়:

```
https://script.google.com/macros/s/AKfycb...../exec
```

সেটা **কপি** করে রাখুন।

## ধাপ ৫ — ওয়েবসাইটে বসান (১ মিনিট)

ফাইল **`docs/config.js`** খুলে তিনটা জিনিস ঠিক করুন:

```javascript
window.CITA_CONFIG = {
  sheetUrl: 'https://script.google.com/macros/s/AKfycb...../exec',  // ধাপ ৪-এর URL
  siteToken: 'যেই শব্দটা আপনি SITE_TOKEN-এ দিয়েছেন',

  payment: {
    bKash:  { label: 'bKash (Personal)',  number: '01XXXXXXXXX', type: 'Send Money' },
    nagad:  { label: 'Nagad (Personal)',  number: '01XXXXXXXXX', type: 'Send Money' },
    bank:   { label: 'Bank transfer', bankName: '...', accountName: '...',
              accountNumber: '...', routing: '...', branch: '...' },
    ...
  }
};
```

তারপর commit + push করুন। **এতই হলে সিস্টেম চালু।**

---

## প্রতিদিনের কাজ

### টাকা approve করা (এক ক্লিক)

1. Google Sheet খুলুন।
2. নতুন row দেখবেন — `Payment` কলামে `PENDING` থাকবে।
3. টাকা পেয়েছেন নিশ্চিত হলে সেই cell-এ লিখুন: **`APPROVED`**

ব্যস। কাস্টমারের প্যানেলে সঙ্গে সঙ্গে **▶ Start** বোতাম চালু হয়ে যাবে।

> চাইলে পরে আমি ছোট্ট একটা admin page বানিয়ে দিই, যেখানে এক ক্লিকে approve করা যাবে —
> Sheet খোলার দরকার হবে না।

### কাস্টমার যা দেখবে

| অবস্থা | কাস্টমারের প্যানেলে |
|---|---|
| জমা দেওয়ার সাথে সাথে | ✅ Submitted + **reference number** + পেমেন্ট নম্বর |
| টাকা পাঠালে | "Payment pending — আমরা যাচাই করছি" |
| আপনি `APPROVED` করলে | **▶ Start my cita search** বোতাম |
| Start চাপলে | 🔍 "Searching…" + ১৫ সেকেন্ড পর পর নিজে আপডেট |
| slot পেলে | 🎉 তারিখ, সময় ও অফিস দেখাবে |

**গোপনীয়তা:** কাস্টমার শুধু নিজের reference দিয়ে নিজের row দেখতে পারবে —
অন্যের তথ্য দেখা যাবে না। আর সবার কাছেই লেখা আছে যে slot সীমিত, তাই
১০০% গ্যারান্টি দেওয়া হয় না।

---

## সমস্যা হলে

| সমস্যা | সমাধান |
|---|---|
| `The status service is not set up yet` | `config.js`-এ `sheetUrl` খালি — ধাপ ৪-এর URL বসান |
| `Reference not found` | Sheet-এ ওই row নেই। ধাপ ৩ `setupSheet` চালিয়েছেন কিনা দেখুন |
| `token` error | `SITE_TOKEN` আর `config.js`-এর `siteToken` মিলছে না |
| `Sheet "Submissions" not found` | Sheet-এর নাম ঠিক `Submissions` কিনা দেখুন, নইলে আবার `setupSheet` চালান |
| Deploy করার পরও কাজ করছে না | **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (প্রতিবার কোড বদলালে এটা করতে হয়) |

---

## পরবর্তী ধাপ (এখনো বাকি)

- [ ] **Cita Hunter-এ auto-import** — আপনার bot যেন Sheet থেকে নিজে থেকে
      `StartRequested = YES` হলে ক্লায়েন্টের ডাটা নিয়ে খোঁজা শুরু করে।
- [ ] টাকা approve করার জন্য ছোট্ট admin page
- [ ] কাস্টমার WhatsApp-এ স্ক্রিনশট পাঠালে সেটা চেনার সুবিধা

আপনি ধাপ ১–৫ শেষ করে বলুন — আমি Cita Hunter patch করে দেব।
