# Proposal Pages — Paid SaaS Product

Couples fill a form, pay ₹30 (or whatever you set), get a private animated
"will you be mine" page to send. Real payment via Razorpay, real backend,
real unique links.

---

## 🏗️ How it actually works (architecture)

```
Couple fills form (create.html)
        ↓
Backend saves a DRAFT page (unpaid) → data/pages.json
        ↓
Backend creates a Razorpay order
        ↓
Razorpay's popup opens → couple pays ₹30
        ↓
Razorpay sends back a signature → backend VERIFIES it's real
        ↓
Page marked "paid" → unique link generated: yoursite.com/p/AbC123xyz
        ↓
Couple sends that link to their partner
        ↓
Partner opens it → sees the animated envelope/reveal/confetti experience
```

**Why this matters:** the `/api/pages/slug/:slug` route refuses to send page
content unless `paid: true`. So nobody can see a page without paying first —
this was tested and confirmed working before this zip was created.

---

## 🧰 Step 1 — Install Node.js (if not already)

Check: `node -v` in your terminal. If it errors, install from https://nodejs.org (LTS version).

## 🧰 Step 2 — Install dependencies

```
cd proposal-saas
npm install
```

## 💳 Step 3 — Create a Razorpay account (this is what lets you actually charge money)

1. Go to https://razorpay.com → Sign Up (free, takes ~5 minutes)
2. Once logged in, go to **Settings → API Keys**
3. Generate **Test Mode** keys first (they start with `rzp_test_...`) — use these
   while building/testing, so no real money moves
4. Later, complete Razorpay's KYC (PAN, bank account) to activate **Live Mode**
   keys (`rzp_live_...`) — only then can you collect real payments

## ⚙️ Step 4 — Configure your `.env` file

```
cp .env.example .env
```

Open `.env` and paste in your Razorpay Key ID + Key Secret:
```
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_test_secret_here
PAGE_PRICE_RUPEES=30
PORT=3000
```

## 🚀 Step 5 — Run it

```
npm start
```

Open: **http://localhost:3000/create.html** — fill the form, it'll open
Razorpay's checkout. In Test Mode, use Razorpay's test card:
`4111 1111 1111 1111`, any future expiry, any CVV.

---

## 📂 Project structure

```
proposal-saas/
├── server/
│   ├── index.js      ← all API routes (create page, payment, fetch page)
│   ├── db.js          ← simple JSON-file database
│   └── payments.js    ← talks to Razorpay's API directly
├── public/
│   ├── create.html/js ← the form couples fill + pay on
│   ├── view.html/js   ← the animated reveal page (what gets shared)
│   └── style.css      ← shared styling
├── data/              ← created automatically, stores all pages (gitignore this!)
├── .env.example       ← copy to .env, fill in your keys
└── package.json
```

---

## 🌐 Step 6 — Put it on the real internet (so people outside your laptop can use it)

Your laptop running `npm start` only works on YOUR computer. To actually sell
this, you need **hosting**. Easiest free/cheap options for a Node.js app:

1. **Render.com** (recommended, has a free tier)
   - Push this folder to a GitHub repo
   - On Render: New → Web Service → connect your repo
   - Build command: `npm install` | Start command: `npm start`
   - Add your `.env` values under Render's "Environment" tab (never upload `.env` to GitHub)
2. **Railway.app** — similar process, also has a free tier to start

Once deployed, you'll get a real URL like `https://your-app.onrender.com`.
Update nothing else — the code already works with whatever domain it's hosted on.

⚠️ **Before going live with real payments:** switch your `.env` to the
`rzp_live_...` keys (only after Razorpay KYC is approved), and seriously
consider a real database (MongoDB Atlas has a free tier) instead of the
JSON file once you have real paying customers — the JSON file works fine
for testing and even moderate traffic, but a real database is safer long-term.

---

## 💰 Where the money actually goes

Razorpay deposits payments into **your linked bank account** (after their
small transaction fee, usually ~2%). You set this up during Razorpay's KYC
step. This app never touches money directly — Razorpay handles all of that
securely; the app just creates orders and verifies they were paid.

---

## 🔒 Security notes (already built in, but know why)

- Payment signature is verified server-side (`payments.js verifySignature`)
  — this is what stops someone from faking a "successful payment" by just
  calling the API with made-up data.
- Page content is only served if `paid: true` in the database — tested and confirmed.
- Never commit your real `.env` file (with real keys) to a public GitHub repo.
