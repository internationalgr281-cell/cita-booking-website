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

## ধাপ ৬ — Cita Hunter-কে ওয়েবসাইটের সঙ্গে যুক্ত করুন (৩ মিনিট)

এটা শুধু আপনার নিজের কম্পিউটারে, একবার করলেই হবে।

1. ডাউনলোড করা **test build** ফোল্ডার:
   `C:\Users\DELL\Desktop\CitaHunterV5-Power-SITE`
2. Chrome খুলুন → `chrome://extensions` → উপরে **Developer mode** চালু রাখুন।
3. আপনার আগের Cita Hunter চালু থাকবেই (কোনো ক্ষতি হবে না) — নতুনটা আলাদা।
   **Load unpacked** → উপরের ফোল্ডারটা বেছে নিন।
   (চাইলে আগে আগেরটা remove করে দিতে পারেন — দুটো একসাথে চালালেও চলবে।)
4. সাইটের **owner page** খুলুন:
   `https://internationalgr281-cell.github.io/cita-booking-website/owner.html`
   (এটা কোথাও link করা নেই, Google-ও ইনডেক্স করবে না।)
5. তিনটা ঘর পূরণ করে **Connect** চাপুন:
   - Extension ID → `chrome://extensions`-এ Cita Hunter-এর Details থেকে
   - Sheet URL → ধাপ ৪-এর `/exec` URL
   - ADMIN_TOKEN → ধাপ ২-এর দ্বিতীয় শব্দটা
6. **Check connection** চাপলে `connected · extension v5.0.2` দেখা উচিত।

এরপর প্রতি মিনিটে extension আপনার Sheet পড়বে:
`StartRequested = YES` দেখলেই কাস্টমারের ডাটা নিয়ে খোঁজা শুরু করবে, আর
`SEARCHING → FOUND` (তারিখ/সময়/অফিস) ফিরে লিখবে।

> **নিরাপত্তা:** ADMIN_TOKEN শুধু আপনার browser-এর মধে (session) আর extension-এ থাকে।
> ওয়েবসাইটের কোনো ফাইলে সেটা লেখা হয় না, তাই public repository-তেও যাবে না।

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
| Owner page-এ `The extension did not answer` | extension ID ভুল, অথবা test build load হয়নি — `chrome://extensions`-এ দেখুন |
| Owner page-এ `origin` error | site origin manifest-এ যুক্ত কিনা দেখুন (external messages শুধু অনুমোদিত origin থেকে আসে) |
| কাস্টমার Start চাপলেও কিছু হয় না | extension-এর লাইসেন্স চালু আছে কিনা, আর Chrome খোলা আছে কিনা দেখুন। Sheet-এর `BotStatus` কলাম কারণ দেখায়: `LICENSE`, `INVALID-DETAILS`, `CHECK-PROCEDURE`, `CHECK-PROVINCE` |
| `BotStatus = CHECK-PROCEDURE` | সেই service-এর নাম extension-এর procedure তালিকায় পাওয়া যায়নি — সাধারণত Recogida/Padrón হয়। Sheet-এর row থেকে Service পরিষ্কার করে আবার Start চাপান |

---

## পরবর্তী ধাপ (এখনো বাকি)

- [x] **Cita Hunter-এ auto-import** — test build তৈরি হয়ে গেছে
      (`CitaHunterV5-Power-SITE`, v5.0.2)। `tests/site-bridge.test.mjs` দিয়ে
      ২৪টা check পাস করেছে। ধাপ ৬ শেষ করলেই চালু।
- [ ] টাকা approve করার জন্য ছোট্ট admin page
- [ ] কাস্টমার WhatsApp-এ স্ক্রিনশট পাঠালে সেটা চেনার সুবিধা

আপনি ধাপ ১–৬ শেষ করে বলুন — তারপর একটা কাস্টমারের সঙ্গে পুরোটা live চালিয়ে দেখব।
