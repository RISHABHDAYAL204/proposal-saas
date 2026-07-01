(async function init() {
  const slug = window.location.pathname.split('/').pop();
  const loading = document.getElementById('loadingState');
  const errorState = document.getElementById('errorState');
  const app = document.getElementById('app');

  try {
    const res = await fetch(`/api/pages/slug/${slug}`);
    if (!res.ok) throw new Error('not found or not paid');
    const data = await res.json();

    loading.style.display = 'none';
    app.style.display = 'block';

    document.getElementById('questionText').textContent = data.question;
    document.getElementById('yesHeading').textContent = `${data.partnerB} said yes. 💍`;

    const linesContainer = document.getElementById('letterLines');
    const lines = data.lines.length ? data.lines : [
      "There's something I've been wanting to ask you."
    ];
    linesContainer.innerHTML = lines.map((line, i) =>
      `<p class="letter-line" data-i="${i}">${escapeHTML(line)}</p>`
    ).join('');

    setupInteractions();
  } catch (err) {
    loading.style.display = 'none';
    errorState.style.display = 'block';
  }
})();

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function setupInteractions() {
  // floating background hearts
  const hearts = ['💛', '💌', '🌷', '✨'];
  for (let i = 0; i < 14; i++) {
    const h = document.createElement('div');
    h.className = 'bg-heart';
    h.textContent = hearts[Math.floor(Math.random() * hearts.length)];
    h.style.left = Math.random() * 100 + 'vw';
    h.style.animationDuration = (10 + Math.random() * 10) + 's';
    h.style.animationDelay = (Math.random() * 8) + 's';
    document.body.appendChild(h);
  }

  const envelopeWrap = document.getElementById('envelopeWrap');
  const sceneEnvelope = document.getElementById('scene-envelope');
  const sceneLetter = document.getElementById('scene-letter');

  envelopeWrap.addEventListener('click', () => {
    if (envelopeWrap.classList.contains('open')) return;
    envelopeWrap.classList.add('open');
    document.querySelector('.tap-hint').style.opacity = '0';

    setTimeout(() => {
      sceneEnvelope.style.display = 'none';
      sceneLetter.classList.add('show');
      const lines = document.querySelectorAll('.letter-line');
      lines.forEach((line, idx) => {
        setTimeout(() => line.classList.add('in'), idx * 900);
      });
      setTimeout(() => {
        document.getElementById('toQuestionBtn').classList.add('in');
      }, lines.length * 900 + 200);
    }, 1300);
  });

  document.getElementById('toQuestionBtn').addEventListener('click', () => {
    sceneLetter.classList.remove('show');
    document.getElementById('scene-question').classList.add('show');
  });

  const noBtn = document.getElementById('noBtn');
  const btnRow = document.getElementById('btnRow');
  const dodgeHint = document.getElementById('dodgeHint');
  let dodgeCount = 0;

  function dodge() {
    dodgeCount++;
    const rowRect = btnRow.getBoundingClientRect();
    const maxX = Math.max(rowRect.width - 110, 40);
    const maxY = Math.max(rowRect.height - 50, 10);
    const randX = (Math.random() - 0.5) * maxX;
    const randY = (Math.random() - 0.5) * maxY * 1.6;
    noBtn.style.position = 'relative';
    noBtn.style.transform = `translate(${randX}px, ${randY}px)`;
    if (dodgeCount >= 1) dodgeHint.classList.add('show');
    if (dodgeCount >= 6) {
      noBtn.textContent = 'okay fine, I give up';
      noBtn.style.opacity = '0.5';
    }
  }

  noBtn.addEventListener('mouseenter', dodge);
  noBtn.addEventListener('click', (e) => { e.preventDefault(); dodge(); });
  noBtn.addEventListener('touchstart', (e) => { e.preventDefault(); dodge(); }, { passive: false });

  document.getElementById('yesBtn').addEventListener('click', () => {
    document.getElementById('scene-question').classList.remove('show');
    document.getElementById('scene-yes').classList.add('show');
    launchConfetti();
  });
}

function launchConfetti() {
  const canvas = document.getElementById('confetti');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#C2705F', '#C79A4B', '#F1D7CE', '#8A6B73', '#F7EFE3'];
  const pieces = Array.from({ length: 140 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * canvas.height * 0.5,
    size: 5 + Math.random() * 6,
    speedY: 2 + Math.random() * 3,
    speedX: (Math.random() - 0.5) * 2,
    rotation: Math.random() * 360,
    rotSpeed: (Math.random() - 0.5) * 8,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));

  let frame = 0;
  const maxFrames = 420;

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.y += p.speedY;
      p.x += p.speedX;
      p.rotation += p.rotSpeed;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation * Math.PI / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
      if (p.y > canvas.height + 20) {
        p.y = -20;
        p.x = Math.random() * canvas.width;
      }
    });
    frame++;
    if (frame < maxFrames) {
      requestAnimationFrame(draw);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  draw();
}

window.addEventListener('resize', () => {
  const canvas = document.getElementById('confetti');
  if (canvas) {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
});
