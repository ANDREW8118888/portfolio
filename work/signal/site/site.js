const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Lettering ----------
// One number, 0 to 1, takes a letter from thin and narrow to black and wide
const cut = u => `"wdth" ${(62 + 63 * u).toFixed(1)}, "wght" ${Math.round(140 + 760 * u)}`;

const STEPS = 8, widths = {};
function measure(letters) {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font-size:200px;line-height:1';
  document.body.append(probe);
  for (const c of new Set(letters)) {
    if (widths[c]) continue;
    widths[c] = Array.from({ length: STEPS + 1 }, (_, i) => {
      const s = document.createElement('span');
      s.textContent = c; s.style.display = 'inline-block'; s.style.fontVariationSettings = cut(i / STEPS);
      probe.append(s);
      return s.getBoundingClientRect().width / 200;
    });
  }
  probe.remove();
}
function widthOf(c, u) {
  const x = clamp(u, 0, 1) * STEPS, i = Math.min(STEPS - 1, Math.floor(x)), w = widths[c];
  return w[i] + (w[i + 1] - w[i]) * (x - i);
}

const title = $('title');
let lines = [], size = 100, energy = [];

function setTitle(name) {
  const words = name.toUpperCase().split(' ');
  measure(words.join(''));
  title.replaceChildren();
  lines = words.map(w => {
    const line = document.createElement('span'); line.className = 'line'; line.setAttribute('aria-hidden', 'true');
    const letters = [...w].map(c => { const s = document.createElement('span'); s.textContent = c; line.append(s); return { c, s }; });
    title.append(line);
    return letters;
  });
  energy = lines.flat().map(() => 0);
  fit();
}

// As large as the screen allows while the longest word still fits
function fit() {
  const w = title.clientWidth, tall = (innerHeight - (innerWidth > 760 ? 316 : 380)) / 2 / .795;
  const longest = Math.max(...lines.map(l => l.reduce((a, { c }) => a + widthOf(c, .1), 0)));
  size = Math.min(tall, w / longest);
  title.style.fontSize = size + 'px';
  letter();
}

// Every line always fills the page. When one letter grows, the others give way.
function letter() {
  const room = title.clientWidth / size - .002;
  let n = 0;
  for (const line of lines) {
    const e = line.map(() => energy[n++]), mean = e.reduce((a, b) => a + b, 0) / e.length;
    const total = k => line.reduce((a, { c }, i) => a + widthOf(c, k + e[i] - mean), 0);
    let lo = -1, hi = 2;
    for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; total(m) < room ? lo = m : hi = m; }
    line.forEach(({ s }, i) => s.style.fontVariationSettings = cut(clamp(lo + e[i] - mean, 0, 1)));
  }
}

// ---------- Each letter listens to its own part of the sound, from bass to treble ----------
const peak = [], wave = $('wave'), pen = wave.getContext('2d');
let spectrum, curve, reach = .1;
function listen() {
  const m = band.meter;
  if (band.on && m) {
    spectrum ||= new Uint8Array(m.frequencyBinCount); curve ||= new Uint8Array(1024);
    m.getByteFrequencyData(spectrum);
    const n = energy.length, bin = f => Math.round(f / (m.context.sampleRate / 2) * spectrum.length);
    for (let i = 0; i < n; i++) {
      const a = bin(45 * 200 ** (i / n)), b = Math.max(a + 1, bin(45 * 200 ** ((i + 1) / n)));
      let v = 0; for (let k = a; k < b; k++) v = Math.max(v, spectrum[k] / 255);
      peak[i] = Math.max(.12, (peak[i] || 0) * .996, v);
      const want = (v / peak[i]) ** 3 * .9;
      energy[i] += (want - energy[i]) * (want > energy[i] ? .5 : .13);
    }
    if (!calm.matches && title.getBoundingClientRect().bottom > 0) letter();
  } else if (energy.some(e => e > .004)) { energy = energy.map(e => e * .85); letter(); }

  if (wave.clientWidth) {
    const w = wave.width = wave.clientWidth * devicePixelRatio, h = wave.height = wave.clientHeight * devicePixelRatio;
    pen.strokeStyle = '#f1efec'; pen.lineWidth = 2 * devicePixelRatio; pen.beginPath();
    if (band.on && m) { m.getByteTimeDomainData(curve); let top = .06; for (const c of curve) top = Math.max(top, Math.abs(c / 128 - 1)); reach = Math.max(top, reach * .98); for (let i = 0; i < 1024; i += 2) pen.lineTo(i / 1023 * w, h / 2 + (curve[i] / 128 - 1) / reach * (h / 2 - 3)); }
    else { pen.moveTo(0, h / 2); pen.lineTo(w, h / 2); }
    pen.stroke();
  }
  if (band.on || energy.some(e => e > .004)) requestAnimationFrame(listen); else running = false;
}
let running = false;
const run = () => { if (!running) { running = true; requestAnimationFrame(listen); } };

// ---------- Station time ----------
function hourNow() {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  return +p.find(x => x.type === 'hour').value + p.find(x => x.type === 'minute').value / 60;
}
const live = () => { const h = hourNow(); return programmes.find(p => h >= p.from && h < p.to); };
const clock = h => String(h % 24).padStart(2, '0') + '.00';

// ---------- What is playing ----------
let current = live(), followLive = true;

function show() {
  setTitle(current.name);
  $('about').textContent = current.about;
  const isLive = current === live();
  $('now').textContent = isLive ? `On air until ${clock(current.to)}, with ${current.host}.` : `${current.from > hourNow() ? 'Yesterday' : 'Today'} at ${clock(current.from)}, with ${current.host}.`;
  if (!isLive) {
    const b = document.createElement('button'); b.className = 'back'; b.textContent = 'Back to live';
    b.onclick = () => { current = live(); followLive = true; show(); if (band.on) band.play(current); };
    $('now').append(b);
  }
  $('playing').textContent = current.name + (innerWidth > 760 ? ` with ${current.host}` : '');
  state();
}
function state() {
  const on = band.on;
  document.body.classList.toggle('on', on);
  document.querySelector('meta[name=theme-color]').content = on ? '#ee4426' : '#f1efec';
  $('play').setAttribute('aria-label', on ? 'Stop' : 'Play');
  $('play').querySelector('path').setAttribute('d', on ? 'M4 4h16v16H4z' : 'M5 2.5 21 12 5 21.5z');
  title.setAttribute('aria-label', `${on ? 'Stop' : 'Play'} ${current.name}`);
  run();
}
async function tune(p) { current = p; followLive = p === live(); const started = band.play(p); show(); await started; state(); }
const toggle = () => { if (band.on) { band.stop(); state(); } else tune(current); };
title.onclick = toggle;
$('play').onclick = toggle;
$('volume').oninput = e => band.volume(e.target.value / 100);

// ---------- Schedule ----------
const list = $('schedule');
const wobble = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

for (const p of programmes) {
  const li = document.createElement('li'), hours = p.to - p.from;
  li.style.setProperty('--hours', hours);
  li.innerHTML = `
    <button class="row" type="button" aria-expanded="false" aria-controls="${p.id}">
      <time>${clock(p.from)}</time><b>${p.name}</b>
      <svg viewBox="0 0 100 ${hours * 6}" preserveAspectRatio="none" aria-hidden="true"></svg>
    </button>
    <div class="more" id="${p.id}"><div>
      <p>${p.about}<br><br>With ${p.host}, ${clock(p.from)} to ${clock(p.to)} every day.</p>
      <table aria-label="Played last time">${p.songs.map(s => `<tr>${s.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>
    </div></div>`;
  li.querySelector('b').style.fontVariationSettings = cut(p.loud);
  // One bar for every ten minutes: how loud it was
  const svg = li.querySelector('svg');
  for (let i = 0; i < hours * 6; i++) {
    const w = clamp(p.loud * 78 + (wobble(p.from * 6 + i) - .4) * (14 + p.loud * 34), 2.5, 100);
    svg.insertAdjacentHTML('beforeend', `<rect x="${100 - w}" y="${i + .16}" width="${w}" height=".62" data-t="${p.from + i / 6}"/>`);
  }
  const row = li.querySelector('.row');
  row.onclick = () => {
    const opening = !li.classList.contains('open');
    list.querySelectorAll('.open').forEach(o => { o.classList.remove('open'); o.querySelector('.row').setAttribute('aria-expanded', false); });
    li.classList.toggle('open', opening);
    row.setAttribute('aria-expanded', opening);
    if (opening) tune(p);
  };
  p.li = li;
  list.append(li);
}

const mark = document.createElement('i');
mark.id = 'clock';
function tick() {
  const h = hourNow(), p = live();
  mark.style.top = `calc((${h} - ${p.from}) * 100% / ${p.to - p.from})`;
  p.li.querySelector('.row').append(mark);
  list.querySelectorAll('rect').forEach(r => r.classList.toggle('later', +r.dataset.t > h));
  if (followLive && current !== p) { current = p; show(); if (band.on) band.play(p); }
}

document.fonts.load('400 20px Archivo').then(() => { show(); tick(); setInterval(tick, 20000); });
addEventListener('resize', () => { fit(); run(); });
