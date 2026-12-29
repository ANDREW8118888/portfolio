const $ = id => document.getElementById(id);
const all = s => document.querySelectorAll(s);
const el = (name, attrs, parent) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.append(e);
  return e;
};
const deg = t => `${t.toFixed(1)}°`;

let day = today(), town = 7;
let swims = [];
try { swims = JSON.parse(localStorage.getItem('kallbad')) || []; } catch {}

// Pale ice at 0 degrees, green summer water at 20
function colour(t) {
  const stops = [[222, 234, 239], [146, 198, 207], [84, 182, 168]];
  const x = Math.max(0, Math.min(1, t / 19)) * 2, i = Math.min(1, Math.floor(x));
  return `rgb(${stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * (x - i)))})`;
}

function advice(t) {
  if (t < 4) return 'In and out. A minute is plenty, and somebody should be holding your towel.';
  if (t < 9) return 'Very cold. Two or three minutes, then wool socks.';
  if (t < 14) return 'Cold, but you can swim to the buoy and back.';
  if (t < 17.5) return 'A proper swim. You will stop noticing the cold after a while.';
  return 'Warm for Vättern. Stay in as long as you like.';
}

// ---------- The year: a curve that is also the surface of the lake ----------
const chart = $('chart'), svg = el('svg', {}, chart);
let W, H, pad, x, y;

function plot() {
  W = chart.clientWidth; H = chart.clientHeight;
  const small = W <= 760, base = H - 74, top = small ? H * .56 : H * .25;
  pad = small ? 20 : 40;
  x = d => pad + d / 364 * (W - 2 * pad);
  y = t => base - (base - top) * t / 19;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.replaceChildren();
  const year = towns[town].curve, r = small ? 17 : 23;

  el('path', { class: 'lake', d: `M0 ${y(year[355])}${year.map((t, d) => `L${x(d).toFixed(1)} ${y(t).toFixed(1)}`).join('')}L${W} ${y(year[10])}V${H}H0Z` }, svg);
  for (const t of [5, 10, 15]) {
    el('path', { class: 'grid', d: `M0 ${y(t)}H${W}` }, svg);
    if (!small) el('text', { x: W - 40, y: y(t) - 7, 'text-anchor': 'end' }, svg).textContent = `${t}°`;
  }
  el('path', { class: 'line' }, svg);
  for (const s of swims) if (s.town === town) el('circle', { class: 'old', cx: x(s.day), cy: y(s.t) + 14, r: 7 }, svg);
  const cap = el('g', { class: 'cap' }, svg);
  el('path', { d: `M${-r} 0A${r} ${r} 0 0 1 ${r} 0Z` }, cap);
  el('path', { class: 'under', d: `M${-r} 0A${r} ${r} 0 0 0 ${r} 0Z` }, cap);
  let d = 0;
  months.forEach((m, i) => { el('text', { x: x(d + lengths[i] / 2), y: H - 26, 'text-anchor': 'middle' }, svg).textContent = small ? m[0] : m; d += lengths[i]; });
}

function pick(e) {
  const b = chart.getBoundingClientRect();
  set(Math.round((e.clientX - b.left - pad) / (b.width - 2 * pad) * 364));
}
chart.addEventListener('pointerdown', e => { stopIntro(); chart.setPointerCapture(e.pointerId); pick(e); });
chart.addEventListener('pointermove', e => { if (chart.hasPointerCapture(e.pointerId)) pick(e); });
chart.addEventListener('keydown', e => {
  const move = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 30, PageDown: -30 }[e.key];
  const to = e.key === 'Home' ? 0 : e.key === 'End' ? 364 : move && day + move;
  if (to === undefined) return;
  e.preventDefault(); stopIntro(); set(to);
});
const range = document.querySelector('.bar input');
range.oninput = () => { stopIntro(); set(+range.value); };

// ---------- Further down ----------
levels.forEach(([m, text]) => {
  const li = document.createElement('li');
  li.innerHTML = `<b>${m} m</b><span>${text}</span>`;
  $('levels').append(li);
});

// Depth between two rows, so that the line has no corners where the scale changes
function metres(u) {
  const i = Math.min(levels.length - 2, Math.floor(u)), f = u - i, at = k => Math.log1p(levels[Math.max(0, Math.min(levels.length - 1, k))][0]);
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return Math.max(0, Math.expm1(b + f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))) / 2));
}

function profile(t) {
  const box = $('profile'), w = box.clientWidth, h = box.clientHeight / levels.length;
  const px = v => 12 + v / 20 * (w - 96), py = i => 15 + i * h;
  box.replaceChildren();
  let d = '';
  for (let u = 0; u <= levels.length - 1; u += .04) d += `${d ? 'L' : 'M'}${px(below(t, metres(u))).toFixed(1)} ${py(u).toFixed(1)}`;
  el('path', { d }, box);
  levels.forEach(([m], i) => {
    const v = below(t, m);
    el('circle', { cx: px(v), cy: py(i), r: 7 }, box);
    el('text', { x: px(v) + 20, y: py(i) + 9, class: i < 2 ? 'light' : '' }, box).textContent = deg(v);
  });
}

// ---------- Around the lake ----------
const place = ([lon, lat]) => [(lon - 14.10) * 320, (58.89 - lat) * 503];
function outline(points) {
  const p = points.map(place), n = p.length, at = i => p[(i + n) % n];
  let d = `M${p[0]}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c}`;
  }
  return d + 'Z';
}
el('path', { d: outline(shore) }, $('map'));
el('path', { d: outline(island), class: 'land' }, $('map'));
const label = el('text', {}, $('map'));
$('list').innerHTML = '<li class="scale" aria-hidden="true"><span></span><div><span>0°</span><span>10°</span><span>20°</span></div><span></span></li>';
towns.forEach((t, i) => {
  const [cx, cy] = place([t.lon, t.lat]);
  t.dot = el('circle', { cx, cy, r: 9 }, $('map'));
  t.dot.onclick = () => move(i);
  const li = document.createElement('li');
  li.innerHTML = `<button type="button">${t.name}<i></i><em></em></button>`;
  t.button = li.firstChild; t.button.onclick = () => move(i);
  $('list').append(li);
  $('town').add(new Option(t.name, i));
});
$('town').onchange = e => move(+e.target.value);

// ---------- Your swims ----------
function drawLog() {
  $('log').replaceChildren(...swims.map((s, i) => {
    const li = document.createElement('li'), b = document.createElement('button');
    for (const v of [dateOf(s.day), towns[s.town].name, deg(s.t), `${s.min} min`]) { const c = document.createElement('span'); c.textContent = v; li.append(c); }
    b.type = 'button'; b.textContent = 'Remove'; b.setAttribute('aria-label', `Remove ${dateOf(s.day)}`);
    b.onclick = () => { swims.splice(i, 1); keep(); };
    li.append(b);
    return li;
  }));
  const min = swims.reduce((a, s) => a + s.min, 0);
  $('total').textContent = swims.length
    ? `${swims.length} ${swims.length === 1 ? 'swim' : 'swims'}, ${min} ${min === 1 ? 'minute' : 'minutes'} in total. The coldest was ${deg(Math.min(...swims.map(s => s.t)))}. ${swims.length === 1 ? 'It is' : 'They are'} marked on the curve at the top.`
    : 'Nothing saved yet. Choose a day and a town above, then save it here.';
}
function keep() {
  swims.sort((a, b) => a.day - b.day);
  try { localStorage.setItem('kallbad', JSON.stringify(swims)); } catch {}
  drawLog(); plot(); draw();
}
$('form').onsubmit = e => { e.preventDefault(); swims.push({ day, town, t: towns[town].year[day], min: +$('minutes').value }); keep(); };

// ---------- Everything follows the day and the town ----------
function draw() {
  const t = towns[town].year[day], name = towns[town].name, date = dateOf(day);
  document.documentElement.style.setProperty('--water', colour(t));
  $('degrees').textContent = deg(t);
  $('advice').textContent = advice(t);
  $('sunset').textContent = `The sun sets at ${sunset(day, towns[town])}.`;
  all('.date').forEach(e => e.textContent = date);
  all('.deg').forEach(e => e.textContent = deg(t));
  all('.where').forEach(e => e.textContent = name);
  chart.setAttribute('aria-valuenow', day);
  chart.setAttribute('aria-valuetext', `${date}, ${t} degrees`);
  range.value = day; range.setAttribute('aria-valuetext', date);
  $('town').value = town;

  // The swimmer floats and leans with the slope of the water
  const c = towns[town].curve, slope = Math.atan2(y(c[Math.min(364, day + 3)]) - y(c[Math.max(0, day - 3)]), x(6) - x(0)) * 180 / Math.PI;
  svg.querySelector('.cap').setAttribute('transform', `translate(${x(day)} ${y(c[day])}) rotate(${Math.max(-32, Math.min(32, slope))})`);
  svg.querySelector('.line').setAttribute('d', `M${x(day)} ${y(t) + 30}V${H - 48}`);

  const [mx, my] = place([towns[town].lon, towns[town].lat]), right = !towns[town].west;
  label.textContent = name;
  for (const [k, v] of [['x', mx + (right ? 24 : -24)], ['y', my + 7], ['text-anchor', right ? 'start' : 'end']]) label.setAttribute(k, v);

  profile(t);
  towns.forEach((p, i) => {
    p.dot.setAttribute('class', i === town ? 'on' : ''); p.dot.setAttribute('r', i === town ? 13 : 9);
    p.button.setAttribute('aria-pressed', i === town);
    p.button.querySelector('i').style.setProperty('--at', `${p.year[day] / 20 * 100}%`);
    p.button.querySelector('em').textContent = deg(p.year[day]);
  });
}
function set(d) { d = Math.max(0, Math.min(364, d)); if (d !== day) { day = d; draw(); } }
function move(i) { town = i; plot(); draw(); }

// On arrival the swimmer crosses the year once, from January to today
let intro = 0;
function stopIntro() { cancelAnimationFrame(intro); intro = 0; }
function arrive() {
  const end = day, t0 = performance.now(), long = 700 + end * 4;
  const go = now => { const k = Math.min(1, (now - t0) / long); set(Math.round(end * (1 - (1 - k) ** 3))); intro = k < 1 ? requestAnimationFrame(go) : 0; };
  intro = requestAnimationFrame(go);
}

const q = new URLSearchParams(location.search);
if (towns[q.get('town')]) town = +q.get('town');
if (q.has('day')) day = Math.max(0, Math.min(364, Math.round(+q.get('day')) || 0));
drawLog(); plot(); draw();
if (!q.has('day') && !matchMedia('(prefers-reduced-motion: reduce)').matches) arrive();
addEventListener('resize', () => { plot(); draw(); });
