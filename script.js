const $ = v => document.querySelector(v);

// inputs & outputs
const shower = $('#shower'), brush = $('#brushing'), bottles = $('#bottles'), garden = $('#garden');
const showerVal = $('#showerVal'), brushVal = $('#brushVal'), bottlesVal = $('#bottlesVal'), gardenVal = $('#gardenVal');
const revealBtn = $('#revealBtn'), tipsBtn = $('#tipsBtn'), resultPanel = $('#resultPanel');
const estLitersEl = $('#estLiters'), scoreEl = $('#score'), tankPercent = $('#tankPercent'), resultText = $('#resultText');
const personalTips = $('#personalTips'), tankSvg = $('#tankSvg'), waves = $('#waves'), wavePath = $('#wavePath');
const resetBtn = $('#resetBtn'), shareBtn = $('#shareBtn');
function syncOutputs() {
  showerVal.value = shower.value;
  brushVal.value = brush.value;
  bottlesVal.value = bottles.value;
  gardenVal.value = garden.value;
}
[shower, brush, bottles, garden].forEach(i => i.addEventListener('input', syncOutputs));
syncOutputs();

function estimateLiters({ s, b, bo, g }) {
  const showerL = s * 9;
  const brushL = b * 1.5;
  const bottlesL = bo * 0.5;
  const gardenL = g * 10;
  const total = Math.round(showerL + brushL + bottlesL + gardenL);
  return Math.max(total, 0);
}

function computeScore(liters) {
  if (liters <= 50) return 92;
  if (liters <= 100) return 76;
  if (liters <= 200) return 48;
  return 22;
}

let currentPercent = 0;
function setTank(percent) {
  percent = Math.max(0, Math.min(100, Math.round(percent)));
  tankPercent.textContent = percent + '%';
  const svgH = 240;
  const translateY = (1 - percent / 100) * svgH;
  waves.setAttribute('transform', `translate(0, ${30 + translateY})`);
  currentPercent = percent;
  // small pulse
  tankPercent.style.transform = 'scale(1.06)';
  setTimeout(() => tankPercent.style.transform = '', 300);
}

// build a gentle wave path based on width
function updateWavePath() {
  // simple large sine-like curve
  const W = 220;
  const H = 60;
  const d = [
    `M -10 ${H / 2}`,
    `Q ${W * 0.12} ${H * 1.1} ${W * 0.3} ${H / 1.2}`,
    `T ${W * 0.6} ${H * 0.9}`,
    `T ${W * 0.9} ${H / 1.1}`,
    `L ${W + 20} ${H + 60}`,
    `L -20 ${H + 60} Z`
  ].join(' ');
  wavePath.setAttribute('d', d);
}
updateWavePath();
window.addEventListener('resize', updateWavePath);

// reveal result with animation and tips
function reveal() {
  const data = {
    s: Number(shower.value),
    b: Number(brush.value),
    bo: Number(bottles.value),
    g: Number(garden.value)
  };
  const liters = estimateLiters(data);
  const score = computeScore(liters);
  estLitersEl.textContent = liters;
  scoreEl.textContent = score;

  // percent for tank visualize relative to 300L cap (demo)
  const percent = Math.min(100, Math.round((liters / 300) * 100));
  // animate from currentPercent to percent smoothly
  const start = currentPercent;
  const diff = percent - start;
  const duration = 700;
  const t0 = performance.now();
  function anim(t) {
    const p = Math.min(1, (t - t0) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    setTank(start + diff * eased);
    if (p < 1) requestAnimationFrame(anim);
    else showResultText(liters, score);
  }
  requestAnimationFrame(anim);
  // show result panel
  resultPanel.classList.add('show');
  resultPanel.setAttribute('aria-hidden', 'false');
}

function showResultText(liters, score) {
  // create surprising but clear message (not obvious)
  let msg = '';
  if (score >= 80) {
    msg = `Amazing — you use about ${liters} L/day. You're saving water better than most! Keep sharing tips.`;
  } else if (score >= 50) {
    msg = `Good — about ${liters} L/day. A few small changes will make a big difference.`;
  } else {
    msg = `Warning — about ${liters} L/day. Try these actions to cut water use quickly.`;
  }
  resultText.textContent = msg;

  // personalized tips (short & actionable)
  const tips = [];
  if (Number(shower.value) > 10) tips.push('Shorten showers — 1–2 minutes less saves a lot.');
  if (Number(brush.value) > 1) tips.push('Turn the tap off while brushing your teeth.');
  if (Number(bottles.value) >= 2) tips.push('Use a reusable bottle instead of single-use plastic.');
  if (Number(garden.value) > 15) tips.push('Water plants early morning or evening to reduce evaporation.');
  if (tips.length === 0) tips.push('Share what you do with friends — teaching helps spread the habit!');

  // render tips
  personalTips.innerHTML = '';
  tips.forEach(t => {
    const li = document.createElement('li');
    li.textContent = t;
    personalTips.appendChild(li);
  });

  // small celebratory pulse / micro-confetti if score good
  if (score >= 80) microConfetti();
}

// small micro-confetti using particles (tiny)
function microConfetti() {
  const n = 18;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('div');
    p.className = 'confetti';
    document.body.appendChild(p);
    const left = window.innerWidth / 2 + (Math.random() * 160 - 80);
    p.style.left = left + 'px';
    p.style.background = ['#00ffd7', '#00bfff', '#fff', '#00ff88'][i % 4];
    p.style.transform = `translateY(0) rotate(${Math.random() * 360}deg)`;
    setTimeout(() => {
      p.style.top = (window.scrollY + 20 + Math.random() * 200) + 'px';
      p.style.transform = `translateY(400px) rotate(${Math.random() * 720}deg)`;
      p.style.opacity = '0';
    }, 20);
    setTimeout(() => p.remove(), 1200);
  }
}

// reset / save (save to localStorage simple)
function resetAll() {
  shower.value = 8; brush.value = 2; bottles.value = 1; garden.value = 10;
  syncOutputs(); estLitersEl.textContent = '--'; scoreEl.textContent = '--';
  setTank(0); resultPanel.classList.remove('show'); resultPanel.setAttribute('aria-hidden', 'true');
  personalTips.innerHTML = '';
  resultText.textContent = '';
  // remove saved
  localStorage.removeItem('aquasmart-pro');
}
function saveResult() {
  const payload = {
    s: shower.value, b: brush.value, bo: bottles.value, g: garden.value,
    liters: estLitersEl.textContent, score: scoreEl.textContent, at: Date.now()
  };
  localStorage.setItem('aquasmart-pro', JSON.stringify(payload));
  shareBtn.textContent = 'Saved ✓';
  setTimeout(() => shareBtn.textContent = 'Save Result', 1200);
}

// tiny confetti element style via JS injection (keeps css compact)
const css = `.confetti{position:fixed;top:40px;width:10px;height:10px;border-radius:2px;z-index:9999;opacity:1;transition:all 1.1s cubic-bezier(.2,.9,.2,1)}`;
const s = document.createElement('style'); s.innerHTML = css; document.head.appendChild(s);

// events
revealBtn.addEventListener('click', reveal);
tipsBtn.addEventListener('click', () => {
  resultPanel.classList.add('show'); resultPanel.setAttribute('aria-hidden', 'false');
  resultText.textContent = 'Quick tips: Fix leaks first, reuse water for plants, teach your family.';
  personalTips.innerHTML = '<li>Check taps monthly</li><li>Use reusable bottles</li><li>Time showers</li>';
});
resetBtn.addEventListener('click', resetAll);
shareBtn.addEventListener('click', saveResult);

// init
setTank(0);

