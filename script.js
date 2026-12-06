const COLORS = ['#df8392', '#e8b04c', '#94baac', '#b991bf'];

function spawn(x, y) {
  const e = document.createElement('i');
  Object.assign(e.style, {
    position: 'fixed',
    left: x + 'px',
    top: y + 'px',
    width: '7px',
    height: '12px',
    borderRadius: '2px',
    zIndex: 5,
    pointerEvents: 'none',
  });
  e.style.background = COLORS[Math.floor(Math.random() * COLORS.length)];
  document.body.append(e);

  const drift = (Math.random() - 0.5) * 240;
  const fall = innerHeight - y + 60;
  const anim = e.animate(
    [
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${drift * 0.4}px, ${fall * 0.5}px) rotate(200deg)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${drift}px, ${fall}px) rotate(420deg)`, opacity: 0 },
    ],
    { duration: 1400 + Math.random() * 900, easing: 'cubic-bezier(0.3,0.6,0.5,1)' }
  );
  anim.onfinish = () => e.remove();
}

function burst(x, y, count = 14) {
  for (let n = 0; n < count; n++) spawn(x + (Math.random() - 0.5) * 80, y + (Math.random() - 0.4) * 60);
}

function fall() {
  for (let n = 0; n < 90; n++) {
    setTimeout(() => spawn(Math.random() * innerWidth, -20), Math.random() * 600);
  }
}

document.getElementById('confettiBtn').addEventListener('click', (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, 30);
  fall();
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('button')) burst(e.clientX, e.clientY, 12);
});

/* ---------- 蜡烛：点亮 / 吹灭 ---------- */

const candleRow = document.getElementById('candleRow');
const wishLine = document.getElementById('wishLine');
const candlesTip = document.getElementById('candlesTip');
const candles = Array.from(candleRow.querySelectorAll('.candle'));

const CANDLE_SVG = '<svg viewBox="0 0 64 260" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' +
  '<defs><clipPath id="candleClip"><rect x="10" y="22" width="44" height="238" rx="12"/></clipPath></defs>' +
  '<rect x="31" y="16" width="2" height="10" rx="1" fill="#5a3d3f"/>' +
  '<rect x="10" y="22" width="44" height="238" rx="12" fill="#fffaf3"/>' +
  '<g clip-path="url(#candleClip)">' +
  '<rect x="-20" y="54" width="110" height="15" fill="#f0b2bb" transform="rotate(-40 32 62)"/>' +
  '<rect x="-20" y="114" width="110" height="15" fill="#f0b2bb" transform="rotate(-40 32 122)"/>' +
  '<rect x="-20" y="174" width="110" height="15" fill="#f0b2bb" transform="rotate(-40 32 182)"/>' +
  '<rect x="-20" y="234" width="110" height="15" fill="#f0b2bb" transform="rotate(-40 32 242)"/>' +
  '</g>' +
  '<rect x="10" y="22" width="7" height="238" rx="3.5" fill="#ffffff59"/>' +
  '<rect x="16" y="22" width="2" height="238" fill="#ffffff4d"/>' +
  '<rect x="45" y="22" width="4" height="238" rx="2" fill="#b3757c38"/>' +
  '</svg>';

candles.forEach((c) => c.insertAdjacentHTML('afterbegin', CANDLE_SVG));

function puff(candle) {
  if (candle.dataset.lit === 'false') return;
  candle.classList.remove('puffing');
  void candle.offsetWidth;
  candle.classList.add('puffing');
  candle.setAttribute('data-lit', 'false');
  setTimeout(() => candle.classList.remove('puffing'), 2300);
}

function updateCandles() {
  const lit = candles.filter((c) => c.dataset.lit === 'true').length;
  if (lit === 0) {
    wishLine.classList.add('done');
    wishLine.textContent = '愿望已送达，球批生日快乐 🎉';
    candlesTip.textContent = '许好了愿，接下来就交给星星啦';
    burst(innerWidth / 2, innerHeight * 0.28, 48);
    fall();
    stopMic();
  } else if (lit < candles.length) {
    wishLine.classList.remove('done');
    wishLine.textContent = `还剩 ${lit} 支，再吹一口就齐活啦 ✨`;
    candlesTip.textContent = '轻轻吸气，然后用力吹 —— 或者再点一下剩下的蜡烛';
  }
}

function lightAll() {
  candles.forEach((c) => c.setAttribute('data-lit', 'true'));
  candlesTip.textContent = '悄悄告诉你：点一下蜡烛，再对着它吹口气';
  wishLine.classList.remove('done');
  wishLine.textContent = '点一下蜡烛可以吹灭它 · 全部吹灭就会许愿成功 ✨';
}

candles.forEach((candle) => {
  candle.addEventListener('click', () => {
    if (candle.dataset.lit === 'true') {
      puff(candle);
      updateCandles();
    }
  });
});

document.getElementById('relightBtn').addEventListener('click', lightAll);

/* ---------- 麦克风吹气（可选的惊喜） ---------- */

let mic = null;
let micStart = 0;

function stopMic() {
  if (!mic) return;
  mic.stream.getTracks().forEach((t) => t.stop());
  mic.ctx.close();
  mic = null;
  const btn = document.getElementById('useMic');
  if (btn) {
    btn.setAttribute('aria-pressed', 'false');
    btn.textContent = '🎙️ 用嘴吹（开麦克风）';
  }
}

document.getElementById('useMic').addEventListener('click', async () => {
  const btn = document.getElementById('useMic');
  if (mic) { stopMic(); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    mic = { stream, ctx, analyser, data };
    micStart = performance.now();
    btn.setAttribute('aria-pressed', 'true');
    btn.textContent = '点击关闭麦克风';
    candlesTip.textContent = '麦克风已开启 · 对着吹口气试试';
    listen();
  } catch {
    candlesTip.textContent = '麦克风没打开，那就点一下蜡烛手动吹灭吧';
    btn.setAttribute('aria-pressed', 'false');
  }
});

function listen() {
  if (!mic) return;
  mic.analyser.getByteFrequencyData(mic.data);
  let low = 0;
  let high = 0;
  const bins = mic.data.length;
  for (let i = 0; i < bins; i++) {
    if (i < bins * 0.35) low += mic.data[i];
    else high += mic.data[i];
  }
  low /= bins * 0.35;
  high /= bins * 0.65;
  if (performance.now() - micStart > 600 && low > 42 && low > high * 1.25) {
    candles.forEach((c) => { if (c.dataset.lit === 'true') puff(c); });
    updateCandles();
    stopMic();
    return;
  }
  requestAnimationFrame(listen);
}
