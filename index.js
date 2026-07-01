require('dotenv').config();
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { nanoid } = require('nanoid');
const db = require('./db');
const { createOrder, verifySignature, RAZORPAY_KEY_ID } = require('./payments');

const app = express();
const PORT = process.env.PORT || 3000;
const PRICE = Number(process.env.PAGE_PRICE_RUPEES || 30);

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Frontend asks this for the current price (so price lives only in .env)
app.get('/api/config', (req, res) => {
  res.json({ price: PRICE });
});

// ---------------------------------------------------------------
// 1) Couple fills the form -> we save a DRAFT page (not live yet)
// ---------------------------------------------------------------
app.post('/api/pages', (req, res) => {
  const { partnerA, partnerB, question, lines, contactEmail } = req.body;

  if (!partnerA || !partnerB || !question) {
    return res.status(400).json({ error: 'partnerA, partnerB and question are required' });
  }

  const page = {
    id: crypto.randomUUID(),
    slug: nanoid(10), // e.g. "p/V1StGXR8_Z" -> short, unguessable
    partnerA,
    partnerB,
    question,
    lines: Array.isArray(lines) ? lines.slice(0, 6) : [],
    contactEmail: contactEmail || null,
    paid: false,
    createdAt: new Date().toISOString()
  };

  db.createPage(page);
  res.status(201).json({ id: page.id, slug: page.slug, price: PRICE });
});

// ---------------------------------------------------------------
// 2) Create a Razorpay order for that page (frontend opens checkout)
// ---------------------------------------------------------------
app.post('/api/payment/create-order', async (req, res) => {
  const { pageId } = req.body;
  const page = db.getPageById(pageId);

  if (!page) return res.status(404).json({ error: 'page not found' });
  if (page.paid) return res.status(400).json({ error: 'page already paid for' });

  try {
    const order = await createOrder(PRICE, page.id);
    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: RAZORPAY_KEY_ID
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'could not create payment order' });
  }
});

// ---------------------------------------------------------------
// 3) Verify payment signature -> mark page as paid/live
// ---------------------------------------------------------------
app.post('/api/payment/verify', (req, res) => {
  const { pageId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const page = db.getPageById(pageId);

  if (!page) return res.status(404).json({ error: 'page not found' });

  const isValid = verifySignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature
  });

  if (!isValid) {
    return res.status(400).json({ error: 'payment verification failed' });
  }

  const updated = db.updatePage(page.id, {
    paid: true,
    paymentId: razorpay_payment_id,
    paidAt: new Date().toISOString()
  });

  res.json({ success: true, slug: updated.slug });
});

// ---------------------------------------------------------------
// 4) Fetch a LIVE page's content (only if paid) — used by view.html
// ---------------------------------------------------------------
app.get('/api/pages/slug/:slug', (req, res) => {
  const page = db.getPageBySlug(req.params.slug);

  if (!page) return res.status(404).json({ error: 'not found' });
  if (!page.paid) return res.status(402).json({ error: 'not paid yet' });

  res.json({
    partnerA: page.partnerA,
    partnerB: page.partnerB,
    question: page.question,
    lines: page.lines
  });
});

// Pretty URL: yoursite.com/p/abc123 -> serves the view page (JS fetches data above)
app.get('/p/:slug', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'view.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log(`   Create a page at  http://localhost:${PORT}/create.html`);
});
