const form = document.getElementById('createForm');
const status = document.getElementById('formStatus');
const payBtn = document.getElementById('payBtn');

// Show the actual price by asking the server (keeps price in one place: .env)
let PRICE = 30;
fetch('/api/config').then(r => r.json()).then(cfg => {
  PRICE = cfg.price;
  document.querySelectorAll('.create-sub, #payBtn').forEach(el => {
    el.innerHTML = el.innerHTML.replace('{{PRICE_PLACEHOLDER}}', `₹${PRICE}`);
  });
}).catch(() => {
  document.querySelectorAll('.create-sub, #payBtn').forEach(el => {
    el.innerHTML = el.innerHTML.replace('{{PRICE_PLACEHOLDER}}', `₹${PRICE}`);
  });
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  status.textContent = 'saving your page...';
  payBtn.disabled = true;

  const payload = {
    partnerA: document.getElementById('partnerA').value.trim(),
    partnerB: document.getElementById('partnerB').value.trim(),
    question: document.getElementById('question').value.trim(),
    contactEmail: document.getElementById('contactEmail').value.trim(),
    lines: [
      document.getElementById('line1').value.trim(),
      document.getElementById('line2').value.trim(),
      document.getElementById('line3').value.trim()
    ].filter(Boolean)
  };

  try {
    // Step 1: save the draft page
    const createRes = await fetch('/api/pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!createRes.ok) throw new Error('could not save page');
    const { id: pageId } = await createRes.json();

    // Step 2: ask backend to create a Razorpay order
    status.textContent = 'opening payment...';
    const orderRes = await fetch('/api/payment/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pageId })
    });
    if (!orderRes.ok) throw new Error('could not start payment');
    const order = await orderRes.json();

    // Step 3: open Razorpay's checkout popup
    const rzp = new Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      order_id: order.orderId,
      name: 'Proposal Pages',
      description: `Page for ${payload.partnerA} & ${payload.partnerB}`,
      handler: async function (response) {
        // Step 4: verify payment on the backend, then show the live link
        status.textContent = 'verifying payment...';
        const verifyRes = await fetch('/api/payment/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pageId,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature
          })
        });

        if (!verifyRes.ok) {
          status.textContent = 'payment succeeded but verification failed — contact support.';
          return;
        }

        const { slug } = await verifyRes.json();
        const link = `${window.location.origin}/p/${slug}`;

        form.style.display = 'none';
        status.textContent = '';
        const box = document.getElementById('resultBox');
        const a = document.getElementById('resultLink');
        a.href = link;
        a.textContent = link;
        box.style.display = 'block';

        document.getElementById('copyBtn').addEventListener('click', () => {
          navigator.clipboard.writeText(link);
          document.getElementById('copyBtn').textContent = 'Copied!';
        });
      },
      modal: {
        ondismiss: function () {
          status.textContent = 'payment cancelled — try again whenever.';
          payBtn.disabled = false;
        }
      },
      theme: { color: '#C2705F' }
    });

    rzp.open();
    payBtn.disabled = false;
    status.textContent = '';

  } catch (err) {
    console.error(err);
    status.textContent = 'something went wrong: ' + err.message;
    payBtn.disabled = false;
  }
});
