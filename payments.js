// Talks to Razorpay's REST API directly (no SDK needed — avoids native build issues).
// Docs: https://razorpay.com/docs/api/orders/ and /payments/
// You need a Razorpay account (free to create) and its Key ID + Key Secret.
// Get them from: Razorpay Dashboard → Settings → API Keys
// Put them in a `.env` file (see .env.example in this folder).

const crypto = require('crypto');

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

function authHeader() {
  const token = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
  return `Basic ${token}`;
}

// amountInRupees e.g. 30 -> Razorpay wants paise (30 * 100 = 3000)
async function createOrder(amountInRupees, receiptId) {
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: authHeader()
    },
    body: JSON.stringify({
      amount: Math.round(amountInRupees * 100),
      currency: 'INR',
      receipt: receiptId
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Razorpay order creation failed: ${errText}`);
  }
  return res.json();
}

// Verifies the signature Razorpay sends back after checkout completes.
// This step is CRITICAL — without it, anyone could fake a "payment success"
// by just calling your verify endpoint with made-up IDs.
function verifySignature({ orderId, paymentId, signature }) {
  const body = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');
  return expected === signature;
}

module.exports = { createOrder, verifySignature, RAZORPAY_KEY_ID };
