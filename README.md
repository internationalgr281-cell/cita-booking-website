# CitaBooking — Spain Cita Document Collection Website

**🌐 Live website:** https://internationalgr281-cell.github.io/cita-booking-website/

Cita previa extranjería booking in Spain — NIE cita, TIE cita, cita para huella (fingerprint), recogida de TIE and empadronamiento / padrón certificate. Fast service in Barcelona, Madrid and every province of Spain. Customers submit their documents online and receive an email confirmation.

কাস্টমাররা ওয়েবসাইটে তাদের তথ্য ও ডকুমেন্ট জমা দেবে, আপনি admin panel থেকে সেগুলো দেখে তাদের cita book করে দেবেন।

## সেবা

- **NIE / TIE Appointment**
- **Cita para Huella** (TIE fingerprint)
- **Certificado / Padrón**

## যা যা আছে

| অংশ | ঠিকানা |
|---|---|
| কাস্টমার সাইট (বাংলা + English) | `http://localhost:3000/` |
| স্ট্যাটাস চেক পেজ | `http://localhost:3000/status.html` |
| Admin Panel | `http://localhost:3000/admin.html` |

## চালানোর নিয়ম

```bash
npm install
npm start
```

তারপর ব্রাউজারে খুলুন: `http://localhost:3000`

## Admin লগইন

পাসওয়ার্ড `.env` ফাইলের `ADMIN_PASSWORD`। ডিফল্ট: `ChangeMe@2026`

**প্রথম কাজ হিসেবে অবশ্যই পাসওয়ার্ড বদলান।**

## Email notification সেটআপ

`.env` ফাইলে SMTP তথ্য বসান:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your@gmail.com
SMTP_PASS=your-app-password
NOTIFY_EMAIL=you@gmail.com
```

Gmail হলে সাধারণ পাসওয়ার্ড নয় — **App Password** ব্যবহার করতে হবে
(Google Account → Security → 2-Step Verification → App passwords)।

SMTP সেট না করলেও সব কাজ চলবে; notification শুধু server console-এ ছাপা হবে।

## কাস্টমার কীভাবে ব্যবহার করবে

1. সাইটে এসে ফর্ম পূরণ করবে (নাম, ইমেইল, ফোন, সেবার ধরন)
2. ডকুমেন্ট আপলোড করবে (PDF/JPG/PNG/WEBP, সর্বোচ্চ ১২টি, প্রতিটি ৮ MB পর্যন্ত)
3. জমা দিলে একটি **রেফারেন্স নম্বর** পাবে (যেমন `CT-2026-841985`)
4. সেই নম্বর দিয়ে status page থেকে স্ট্যাটাস দেখতে পারবে

## আপনি (Admin) কীভাবে কাজ করবেন

1. প্রতিটি নতুন submission এ আপনার email-এ notification আসবে
2. Admin Panel এ গিয়ে সব submission দেখবেন — তথ্য + আপলোড করা ডকুমেন্ট
3. ডকুমেন্ট "View" করে খুলে যাচাই করবেন
4. স্ট্যাটাস বদলাবেন: `New` → `Under review` → `Booked` → `Completed` (অথবা `Rejected`)
5. কোনো নোট লিখলে সেটা save হবে
6. স্ট্যাটাস বদলালে কাস্টমারকে automatically email যাবে (SMTP সেট থাকলে)

## কাঠামো

```
cita-booking-website/
├── server.js          # Express server + API + auth
├── db.js              # SQLite database (node:sqlite, কোনো extra setup নেই)
├── mailer.js          # Email notification (nodemailer)
├── .env               # আপনার configuration
├── data/cita.db       # Database (automatic তৈরি হয়)
├── uploads/           # কাস্টমারদের ডকুমেন্ট (automatic তৈরি হয়)
└── public/
    ├── index.html     # কাস্টমার সাইট (ফর্ম সহ)
    ├── status.html    # স্ট্যাটাস চেক পেজ
    ├── admin.html     # Admin Panel
    ├── style.css      # ডিজাইন
    ├── i18n.js        # বাংলা + English অনুবাদ
    ├── app.js         # ফর্ম ও আপলোড logic
    └── admin.js       # Admin Panel logic
```

## API

| Method | Path | কাজ |
|---|---|---|
| `POST` | `/api/submissions` | নতুন submission + ডকুমেন্ট জমা |
| `GET` | `/api/status/:ref` | রেফারেন্স দিয়ে স্ট্যাটাস |
| `POST` | `/api/admin/login` | অ্যাডমিন লগইন |
| `GET` | `/api/admin/stats` | পরিসংখ্যান |
| `GET` | `/api/admin/submissions` | তালিকা (`?status=` ও `?q=` ফিল্টার) |
| `PATCH` | `/api/admin/submissions/:id` | স্ট্যাটাস/নোট আপডেট |
| `GET` | `/api/admin/documents/:id` | ডকুমেন্ট ডাউনলোড |

## গোপনীয়তা ও নিরাপত্তা

- ডকুমেন্ট শুধু `uploads/` ফোল্ডারে রাখা হয়, সরাসরি ওয়েব থেকে দেখা যায় না (admin login লাগে)
- শুধু PDF/JPG/PNG/WEBP ফাইল গ্রহণযোগ্য, প্রতিটি সর্বোচ্চ ৮ MB
- Admin route সবগুলো login ছাড়া খোলা যায় না
- Session cookie HttpOnly

## সমস্যা হলে

- **Port ব্যস্ত:** `.env` এ `PORT=3000` বদলে অন্য নম্বর দিন
- **Email আসছে না:** `.env` এ SMTP তথ্য ঠিক আছে কিনা দেখুন, তারপর server restart করুন
- **ডাটা মুছে ফেলতে চাইলে:** server বন্ধ করে `data/cita.db` ডিলিট করুন (আবার নতুন করে তৈরি হবে)
