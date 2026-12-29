const $ = id => document.getElementById(id);
const input = $('name'), big = $('big');
let who = 'Linnea', mine = [];
try { mine = JSON.parse(localStorage.getItem('fro')) || []; } catch {}
const asked = new URLSearchParams(location.search).get('name');
if (asked && spell(asked).length) who = asked.slice(0, 14);

// ---------- The big flower ----------
function fit() {
  const w = document.documentElement.clientWidth, h = document.querySelector('.sow').clientHeight;
  const size = Math.min(w * .94 / Math.max(1.2, widthAt(input.value || 'n', 'Caprasimo')), w * .24, h * .34);
  input.style.fontSize = size + 'px';
  return size;
}
function grow(how) {
  const size = fit(), box = document.querySelector('.sow'), H = box.clientHeight, W = document.documentElement.clientWidth, small = W <= 1100;
  const s = spell(input.value), col = paletteOf(s.length ? s : spell(who));
  const root = document.documentElement.style;
  root.setProperty('--bg', col.bg); root.setProperty('--ink', col.ink); root.setProperty('--a', col.a);
  document.querySelector('meta[name=theme-color]').content = col.bg;

  if (!s.length) $('read').textContent = 'Nothing sown yet.';
  else {
    who = input.value.trim();
    const raw = [...who].filter(c => /[\p{L}\p{N}]/u.test(c)).map(c => c.toUpperCase()), times = Math.max(1, Math.ceil(9 / s.length));
    $('read').textContent = `Clockwise from the top: ${raw.join(', ')}. ${['', 'Once', 'Twice', 'Three times', 'Four times', 'Five times'][times] || times + ' times'} round.`;
  }

  // It stands on the same line as the letters, behind them, and reaches the top of the page
  const top = small ? $('read').offsetTop + $('read').offsetHeight + (W > 760 ? 40 : 26) : 24, r = Math.min((H - size * .85 - top) * .39, W * (!small ? .22 : W > 760 ? .32 : .385)), foot = size * .23 + r * .03, room = H - foot - top, h = room - r * 1.02;
  big.setAttribute('viewBox', `${-H / 2} ${-(H - foot)} ${H} ${H}`);
  big.innerHTML = s.length
    ? `<g class="turn"><g class="sway"><g class="${how}">${plant(input.value, h, r, col, (size * .74 + r * .12) / h)}</g></g></g>`
    : `<ellipse cy="${-size * .16}" rx="${size * .1}" ry="${size * .16}" fill="${col.c}"/>`;
  if (!s.length) return;

  $('small').innerHTML = `<g class="typed">${head(s, 124, col)}</g>`;
  drawAlphabet(s, col);
  $('front').innerHTML = packetFront(who); $('back').innerHTML = packetBack(who);
  document.querySelectorAll('.who').forEach(e => e.textContent = who);
}
input.value = who;
input.oninput = () => grow('typed');
input.onkeydown = e => { if (e.key === 'Enter') input.blur(); };
input.onblur = () => { if (!spell(input.value).length) { input.value = who; grow('new'); } };
function write(n, to) { input.value = n; grow('new'); if (to) $(to).scrollIntoView(); }

// Like most flowers it turns towards the light, and the pointer is the light
if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') big.style.setProperty('--sun', (e.clientX / innerWidth - .5) * 2); }, { passive: true });

// ---------- Petals ----------
for (const l of letters) {
  const li = document.createElement('li');
  li.innerHTML = `<button type="button" aria-label="Add ${l}"><svg viewBox="-62 -112 124 116"></svg>${l}</button>`;
  li.firstChild.onclick = () => { if (input.value.length < 14) { input.value += input.value ? l.toLowerCase() : l; grow('typed'); } };
  $('alphabet').append(li);
}
function drawAlphabet(s, col) {
  [...$('alphabet').children].forEach((li, i) => {
    const l = letters[i], b = li.firstChild;
    b.className = s.includes(l) ? 'in' : '';
    b.firstChild.innerHTML = `<path d="${petal(l, 100, 112)}" fill="${vowels.includes(l) ? col.b : col.a}"/>${Array.from({ length: dots[l] || 0 }, (_, k) => `<circle cx="${(k - (dots[l] - 1) / 2) * 14}" cy="-74" r="4.6" fill="${col.bg}"/>`).join('')}`;
  });
}

// ---------- Packets ----------
$('print').onclick = () => { $('sheet').innerHTML = printSheet(who); print(); };
addEventListener('beforeprint', () => { $('sheet').innerHTML = printSheet(who); });
function stock() {
  $('words').replaceChildren(...['Thank you', 'Be brave', 'Goodbye', 'Get well', 'Sorry', 'Miss you', 'Good luck', 'Congrats'].map(w => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', w); b.innerHTML = packetFront(w); b.onclick = () => write(w, 'top');
    li.append(b); return li;
  }));
}

// ---------- Meadow ----------
const staff = ['Astrid', 'Nils', 'Saga', 'Omar', 'Wilma', 'Leo', 'Freja', 'Yusuf', 'Ebba', 'Liam', 'Maja', 'Hugo', 'Noor', 'Ines', 'Karl', 'Tove', 'Malin', 'Axel', 'Selma', 'Viggo', 'Amina', 'Björn', 'Åsa', 'Örjan', 'Kim', 'Mei', 'Haoan', 'Pia', 'Zoe', 'Quinn', 'Rut', 'Per', 'Ylva', 'Jack', 'Dina', 'Gustav', 'Bo', 'Cilla'];
const hills = [['#a9d66b', 520, 34, .0043, 1], ['#6cbd5b', 640, 30, .0036, 3.4], ['#2f8f56', 770, 24, .005, 5.2], ['#0c3d2e', 876, 9, .006, 2]];
const ridge = (k, x) => hills[k][1] + Math.sin(x * hills[k][3] + hills[k][4]) * hills[k][2] + Math.sin(x * hills[k][3] * 2.3 + k) * hills[k][2] * .35;
const chance = n => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5; return v - Math.floor(v); };

function sowMeadow(fresh) {
  const g = $('ground'), rows = [[], [], []];
  staff.forEach((n, i) => { const k = i % 3, slot = Math.floor(i / 3), count = Math.ceil((staff.length - k) / 3); rows[k].push({ n, x: (slot + .5 + (chance(i) - .5) * .55) * 1600 / count, size: [30, 43, 58][k] * (.85 + chance(i + 50) * .35), tall: [2.7, 2.7, 2.5][k] * (.85 + chance(i + 99) * .4) }); });
  // New flowers go into the gaps between the others, starting in the middle
  const near = rows[2].map(f => f.x).sort((a, b) => a - b), gaps = near.slice(1).map((x, i) => (x + near[i]) / 2).sort((a, b) => Math.abs(a - 800) - Math.abs(b - 800));
  mine.forEach((m, i) => rows[2].push({ n: m, x: gaps[i % gaps.length], size: 68, tall: 1.9, front: 74, fresh: fresh && i === mine.length - 1 }));
  let out = '';
  hills.forEach(([fill], k) => {
    let d = `M0 900`; for (let x = 0; x <= 1600; x += 40) d += `L${x} ${ridge(k, x).toFixed(1)}`;
    out += `<path d="${d}L1600 900Z" fill="${fill}"/>`;
    (rows[k] || []).forEach((f, i) => {
      const col = { ...paletteOf(spell(f.n)), leaf: ['#3f8a4a', '#1c6e48', '#0c3d2e'][k] };
      col.bg = k === 0 ? '#ffd9a0' : ['', '#a9d66b', '#6cbd5b'][k];
      // Pale petals would vanish against the sky, so the ground colour of the packet takes their place
      out += `<g class="one" tabindex="0" role="button" aria-label="${safe(f.n)}" data-n="${safe(f.n)}" transform="translate(${f.x.toFixed(0)} ${(ridge(k, f.x) + 26 + (f.front || 0)).toFixed(0)})"><g class="sway" style="--slow:${(4 + chance(i + k * 7) * 4).toFixed(1)}s"><g class="${f.fresh ? 'new' : ''}">${plant(f.n, f.size * f.tall, f.size, col)}</g></g></g>`;
    });
  });
  g.innerHTML = out;
  $('dig').hidden = !mine.length;
}
const tag = $('tag');
function show(e) {
  const one = e.target.closest('.one');
  if (!one) { tag.style.opacity = 0; return; }
  const a = one.querySelector('.head').getBoundingClientRect(), b = $('meadow').getBoundingClientRect();
  tag.textContent = one.dataset.n;
  const x = Math.max(8, Math.min(b.width - tag.offsetWidth - 8, a.left + a.width / 2 - b.left - tag.offsetWidth / 2));
  tag.style.transform = `translate(${x}px, ${Math.max(4, a.top - b.top - 44)}px)`; tag.style.opacity = 1;
}
$('ground').addEventListener('pointerover', show);
$('ground').addEventListener('pointerleave', () => tag.style.opacity = 0);
$('ground').addEventListener('focusin', show);
$('ground').addEventListener('click', e => { const one = e.target.closest('.one'); if (one) write(one.dataset.n, 'top'); });
$('ground').addEventListener('keydown', e => { if (e.key === 'Enter') { const one = e.target.closest('.one'); if (one) write(one.dataset.n, 'top'); } });
function keep(fresh) { try { localStorage.setItem('fro', JSON.stringify(mine)); } catch {} sowMeadow(fresh); }
$('plant').onclick = () => { mine.push(who); if (mine.length > 12) mine.shift(); keep(true); };
$('dig').onclick = () => { mine = []; keep(false); };

// Nothing sways while nobody is looking
const watch = new IntersectionObserver(list => list.forEach(e => e.target.classList.toggle('still', !e.isIntersecting)));
document.querySelectorAll('.sow, .meadow').forEach(e => watch.observe(e));

// The letters are measured, so wait for the typeface
Promise.all([document.fonts.load('400 20px Caprasimo'), document.fonts.load('500 20px Familjen')]).then(() => {
  grow('new'); stock(); sowMeadow(false);
  if (matchMedia('(hover: hover)').matches && !location.hash) { input.focus({ preventScroll: true }); input.setSelectionRange(99, 99); }
});
addEventListener('resize', () => grow(''));
