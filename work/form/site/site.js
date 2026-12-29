const $ = id => document.getElementById(id);
const COUNT = 36;
const kr = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + ' kr';

const materials = {
  steel: { name: 'Steel', price: 9800, sold: [2, 3, 11, 12, 19, 24, 30, 35], text: 'Cast in two halves, welded, then brushed by hand along the line. It is hollow, with walls three millimetres thick, and weighs 4.0 kg.' },
  plaster: { name: 'Plaster', price: 3200, sold: [1, 5, 6, 9, 14, 17, 18, 22, 23, 27, 31, 33, 36], text: 'Poured in one piece and left as it comes out of the mould. Matt, dry and easy to mark. It weighs 2.1 kg.' },
  lacquer: { name: 'Lacquer', price: 12400, sold: [4, 8, 16, 21, 28], text: 'Carved from lime wood under eleven coats of black lacquer, each polished before the next. The lightest one, at 1.0 kg.' },
};
const file = (m, n) => `turn/${m}-${String(n % COUNT).padStart(2, '0')}.webp`;

let material = 'steel', turn = 32;      // turn counts in steps of ten degrees and may be a fraction
let bag = [];
try { bag = (JSON.parse(localStorage.getItem('form')) || []).filter(i => materials[i.m]); } catch {}

const number = () => ((Math.round(turn) - 1) % COUNT + COUNT) % COUNT + 1;
const sold = (m, n) => materials[m].sold.includes(n);
const inBag = (m, n) => bag.some(i => i.m === m && i.n === n);

// ---------- Photographs ----------
const canvas = $('turn'), pen = canvas.getContext('2d'), frames = {};
function load(m) {
  if (frames[m]) return;
  frames[m] = [];
  // The nearest angles first, then the rest
  const order = Array.from({ length: COUNT }, (_, i) => (number() + (i % 2 ? (i + 1) / 2 : -i / 2) + COUNT * 2) % COUNT);
  order.forEach((k, i) => setTimeout(() => {
    const img = new Image(); img.onload = () => { frames[m][k] = img; if (m === material) paint(); }; img.src = file(m, k);
  }, i < 6 ? 0 : 60 + i * 12));
}
function frame(m) {
  const k = number() % COUNT, list = frames[m] || [];
  for (let d = 0; d <= COUNT / 2; d++) { const hit = list[(k + d) % COUNT] || list[(k - d + COUNT) % COUNT]; if (hit) return hit; }
}
let last = null, fade = 1;
function paint() {
  const now = frame(material);
  if (!now) return;
  pen.clearRect(0, 0, 720, 720);
  if (last && fade < 1) { pen.globalAlpha = 1 - fade; const old = frame(last); if (old) pen.drawImage(old, 0, 0, 720, 720); }
  pen.globalAlpha = fade; pen.drawImage(now, 0, 0, 720, 720); pen.globalAlpha = 1;
}

// ---------- Line drawing ----------
const sheet = $('sheet');
const path = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(3)} ${(-y).toFixed(3)}`).join('');
const cm = v => (v * CM).toFixed(1);

function draw() {
  const a = number() * Math.PI / 18, small = innerWidth <= 760;
  const views = { front: outline('front', a), side: outline('side', a), top: outline('top', a) };
  // On a wide screen the three views stand on one line. On a narrow screen two share a row.
  const at = small ? { front: [4, -7], side: [11.2, -7], top: [4, -16.6] } : { front: [4.1, -6.4], side: [12.4, -6.4], top: [21.1, -6.4] };
  sheet.setAttribute('viewBox', small ? '0 .2 14.6 19' : '0 0 24.2 7.8');
  let out = '';
  for (const [name, { lines, box, axis }] of Object.entries(views)) {
    const [l, b, r, t] = box, [x, y] = at[name], mid = name === 'top' ? 2.84 : 0;
    const w = r - l, h = t - b, g = .55;
    out += `<g transform="translate(${x} ${-y - (name === 'top' ? 2.84 : 0)})">
      <path class="axis" d="${path([...axis, axis[0]])}"/>
      ${lines.filter(s => s.length > 1).map(s => `<path class="edge" d="${path(s)}"/>`).join('')}
      <path class="size" d="M${l} ${-b + .3}V${-b + g + .35}M${r} ${-b + .3}V${-b + g + .35}M${l} ${-b + g}H${r}"/>
      <text x="${(l + r) / 2}" y="${-b + g + (small ? 1 : .62)}" text-anchor="middle">${cm(w)}</text>
      ${name === 'side' ? '' : `<path class="size" d="M${l - .3} ${-b}H${l - g - .35}M${l - .3} ${-t}H${l - g - .35}M${l - g} ${-b}V${-t}"/>
      <text transform="translate(${l - g - (small ? .35 : .24)} ${-(b + t) / 2}) rotate(-90)" text-anchor="middle">${cm(h)}</text>`}
    </g>`;
  }
  sheet.innerHTML = out;
}

// ---------- Turning, by hand ----------
let spin = 0, held = null, shown = 0;
function follow() {
  const n = number();
  if (n !== shown) { shown = n; update(); }
}
function coast() {
  if (held || Math.abs(spin) < .004) { if (!held) { turn = Math.round(turn); follow(); } return; }
  turn += spin; spin *= .94; follow(); requestAnimationFrame(coast);
}
for (const [el, direction] of [[canvas, 1], [sheet, 1]]) {
  el.addEventListener('pointerdown', e => { held = { x: e.clientX, turn, t: e.timeStamp }; spin = 0; stopHello(); el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => {
    if (!held) return;
    const next = held.turn + direction * (e.clientX - held.x) / (innerWidth > 760 ? 26 : 13);
    spin = (next - turn) * .6 + spin * .4; turn = next; follow();
  });
  for (const end of ['pointerup', 'pointercancel']) el.addEventListener(end, () => { if (held) { held = null; if (matchMedia('(prefers-reduced-motion: reduce)').matches) spin = 0; coast(); } });
}
canvas.addEventListener('keydown', e => {
  const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (step) { e.preventDefault(); stopHello(); go(number() + step); }
});
// Take the short way round to a number
function go(n) {
  spin = 0; stopHello();
  const from = Math.round(turn), way = ((n - from) % COUNT + COUNT * 1.5) % COUNT - COUNT / 2, t0 = performance.now(), long = Math.abs(way) * 45;
  const move = now => { const k = long ? Math.min(1, (now - t0) / long) : 1; turn = from + way * (1 - (1 - k) ** 3); follow(); if (k < 1 && !held) requestAnimationFrame(move); };
  move(t0 + (matchMedia('(prefers-reduced-motion: reduce)').matches ? 1e6 : 0));
}
// It turns a little by itself once, to show that it can
let hello = 0;
function stopHello() { cancelAnimationFrame(hello); hello = 0; }
function greet() {
  const from = turn, t0 = performance.now();
  const move = now => { const k = Math.min(1, (now - t0) / 2200); turn = from + 8 * (1 - (1 - k) ** 3); follow(); if (k < 1) hello = requestAnimationFrame(move); };
  hello = requestAnimationFrame(move);
}

// ---------- Page ----------
for (const [key, m] of Object.entries(materials)) {
  $('choice').insertAdjacentHTML('beforeend', `<label><input type="radio" name="material" value="${key}"><i style="background-image:url(img/${key}-dot.webp)"></i>${m.name}</label>`);
  $('materials').insertAdjacentHTML('beforeend', `<article><img src="img/${key}.webp" alt="Close view of the ${key} surface" width="1000" height="1250" loading="lazy"><div><h2>${m.name}, ${kr(m.price)}</h2><p>${m.text}</p><button type="button" data-m="${key}">Show it in ${key}</button></div></article>`);
}
for (let n = 1; n <= COUNT; n++) {
  const li = document.createElement('li'); li.textContent = n; li.onclick = () => go(n); $('ruler').append(li);
  const c = document.createElement('li');
  c.innerHTML = `<button type="button"><img alt="" width="720" height="720" loading="lazy"><span>${n}</span></button>`;
  c.firstChild.onclick = () => { scrollTo({ top: 0 }); go(n); };
  $('contact').append(c);
}
$('choice').onchange = e => choose(e.target.value);
$('materials').onclick = e => { const m = e.target.dataset.m; if (m) { choose(m); scrollTo({ top: 0 }); } };

function choose(m) {
  if (m === material) return;
  last = material; material = m; load(m);
  const t0 = performance.now();
  const mix = now => { fade = Math.min(1, (now - t0) / 300); paint(); if (fade < 1) requestAnimationFrame(mix); };
  mix(t0); setMaterial(); update();
}
function setMaterial() {
  document.body.dataset.material = material;
  document.querySelectorAll('.material').forEach(e => e.textContent = material);
  document.querySelector(`#choice [value=${material}]`).checked = true;
  $('contact').querySelectorAll('img').forEach((img, i) => img.src = file(material, i + 1));
}
function update() {
  const n = number(), m = materials[material];
  paint(); draw();
  $('piece').textContent = `Number ${n} in ${material}`;
  $('price').textContent = sold(material, n) ? 'Sold' : kr(m.price);
  $('add').disabled = sold(material, n);
  $('add').textContent = sold(material, n) ? 'Turn to another' : inBag(material, n) ? 'In your bag' : 'Choose this front';
  canvas.setAttribute('aria-valuenow', n);
  canvas.setAttribute('aria-valuetext', `Number ${n}, ${sold(material, n) ? 'sold' : 'available'}`);
  [...$('ruler').children].forEach((li, i) => li.className = `${i + 1 === n ? 'on' : ''} ${sold(material, i + 1) ? 'sold' : ''}`);
  [...$('contact').children].forEach((li, i) => {
    li.className = sold(material, i + 1) ? 'sold' : '';
    li.firstChild.setAttribute('aria-pressed', i + 1 === n);
    li.firstChild.setAttribute('aria-label', `Number ${i + 1}${sold(material, i + 1) ? ', sold' : ''}`);
  });
}

// ---------- Bag ----------
function drawBag() {
  $('count').textContent = bag.length;
  $('items').replaceChildren(...bag.map((item, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<img src="${file(item.m, item.n)}" alt=""><span>Number ${item.n} in ${item.m}<br>${kr(materials[item.m].price)}</span><button type="button" aria-label="Remove number ${item.n}">Remove</button>`;
    li.querySelector('button').onclick = () => { bag.splice(i, 1); keep(); };
    return li;
  }));
  $('sum').textContent = bag.length ? `Together ${kr(bag.reduce((a, i) => a + materials[i.m].price, 0))}` : 'Nothing chosen yet.';
  $('order').hidden = !bag.length;
}
function keep() { try { localStorage.setItem('form', JSON.stringify(bag)); } catch {} drawBag(); update(); }
$('add').onclick = () => { if (!inBag(material, number())) { bag.push({ m: material, n: number() }); keep(); } $('bag').showModal(); };
$('open').onclick = () => { drawBag(); $('bag').showModal(); };
$('close').onclick = () => $('bag').close();
$('bag').onclick = e => { if (e.target === $('bag')) $('bag').close(); };
$('order').onclick = () => { $('sum').textContent = 'This is a design concept, so nothing was ordered and nothing was sent. Thank you for trying it.'; $('order').hidden = true; };

const start = new URLSearchParams(location.search);
if (materials[start.get('material')]) material = start.get('material');
if (+start.get('number') >= 1 && +start.get('number') <= COUNT) turn = Math.round(+start.get('number'));
setMaterial(); load(material); drawBag(); follow();
addEventListener('resize', draw);
if (!start.has('number') && !matchMedia('(prefers-reduced-motion: reduce)').matches) { turn -= 8; follow(); greet(); }
