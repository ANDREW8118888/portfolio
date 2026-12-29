const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const icons = { play: 'M5 2.5 21 12 5 21.5z', stop: 'M4 4h16v16H4z' };
const icon = (el, on) => el.querySelector('path').setAttribute('d', on ? icons.stop : icons.play);

// ---------- Station time ----------
function hourNow() {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  return +p.find(x => x.type === 'hour').value + p.find(x => x.type === 'minute').value / 60;
}
const programmeAt = h => programmes.find(p => h >= p.from && h < p.to) || programmes[programmes.length - 1];
const clock = h => String(h).padStart(2, '0') + '.00';

// ---------- The dial is the day, from midnight to midnight ----------
let live = true, at = hourNow(), current = programmeAt(at), level = .7;

for (let h = 0; h <= 24; h++) {
  $('scale').insertAdjacentHTML('beforeend', `<u class="${h % 3 ? '' : 'long'}" style="left:${h / .24}%"></u>${h % 3 ? '' : `<span style="left:${h / .24}%">${String(h).padStart(2, '0')}</span>`}`);
}
for (const p of programmes) {
  p.part = document.createElement('s');
  p.part.style.cssText = `left:${p.from / .24 + .4}%;width:${(p.to - p.from) / .24 - .8}%`;
  $('scale').append(p.part);
}

function show() {
  const on = band.on, now = hourNow();
  document.body.classList.toggle('on', on);
  $('show').textContent = current.name;
  $('when').textContent = live ? `with ${current.host}, until ${clock(current.to)}` : `with ${current.host}, ${current.from > now ? 'yesterday' : 'today'} at ${clock(current.from)}`;
  $('needle').style.left = at / .24 + '%';
  $('dial').value = at;
  $('dial').setAttribute('aria-valuetext', `${clock(Math.floor(at))}, ${current.name}`);
  $('tuner').firstChild.style.transform = `rotate(${at * 30}deg)`;
  $('tuner').setAttribute('aria-valuenow', at.toFixed(1)); $('tuner').setAttribute('aria-valuetext', current.name);
  $('volume').firstChild.style.transform = `rotate(${level * 270 - 135}deg)`;
  $('volume').setAttribute('aria-valuenow', Math.round(level * 100));
  $('lamp').textContent = live ? 'On air' : 'Recording';

  for (const b of [$('go'), $('power'), $('play')]) { icon(b, on); b.setAttribute('aria-label', on ? 'Stop' : live ? 'Listen live' : `Play ${current.name}`); }
  $('powerword').textContent = on ? 'Stop' : 'Play';
  // When you have tuned away from the live programme, the button takes you back
  $('go').lastChild.textContent = !live ? 'Back to live' : on ? 'Stop' : 'Listen live';
  if (!live) { icon($('go'), false); $('go').setAttribute('aria-label', 'Back to live'); }
  $('playing').textContent = `${current.name} with ${current.host}`;

  for (const p of programmes) {
    p.part.className = p === current ? 'now' : '';
    const playing = on && p === current;
    p.li.classList.toggle('playing', playing);
    icon(p.li.querySelector('.round'), playing);
    p.li.querySelector('.round').setAttribute('aria-label', `${playing ? 'Stop' : 'Play'} ${p.name}`);
    p.li.querySelector('time em').textContent = p === programmeAt(now) ? 'On now' : '';
  }
  run();
}

async function start() { const ready = band.play(current); show(); await ready; show(); }
function stop() { band.stop(); show(); }
const toggle = () => band.on ? stop() : start();

function tune(h) {
  at = clamp(h, 0, 23.99);
  live = Math.abs(at - hourNow()) < .2;
  const p = programmeAt(at), changed = p !== current;
  current = p;
  band.crackle(changed ? .5 : .1);
  if (changed && band.on) band.play(p);
  show();
}
function goLive() { live = true; at = hourNow(); current = programmeAt(at); start(); }

$('go').onclick = () => live ? toggle() : goLive();
$('power').onclick = $('play').onclick = toggle;
$('dial').oninput = e => tune(+e.target.value);

// ---------- Knobs turn with the hand: the angle around the middle is what counts ----------
function knob(el, turn, step) {
  let last;
  const angle = e => { const b = el.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI; };
  el.onpointerdown = e => { el.setPointerCapture(e.pointerId); last = angle(e); };
  el.onpointermove = e => { if (last === undefined) return; const a = angle(e); turn(((a - last + 540) % 360) - 180); last = a; };
  el.onpointerup = el.onpointercancel = () => last = undefined;
  el.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); turn(d * step); } };
}
knob($('tuner'), d => tune(at + d / 30), 15);
knob($('volume'), d => { level = clamp(level + d / 270, 0, 1); band.volume(level); show(); }, 13.5);

// ---------- Programmes ----------
// One bar of the music as dots: the same patterns that the sound is made from
function dots(p) {
  let out = `<rect class="head" x="0" y="-.1" width="1" height="6.2" rx=".3"/>`;
  out += p.pad > .3 ? `<rect x=".2" y=".36" width="15.6" height=".28" rx=".14"/>` : Array.from({ length: 16 }, (_, i) => `<circle cx="${i + .5}" cy=".5" r=".07"/>`).join('');
  ['keys', 'bass', 'snare', 'kick', 'hat'].forEach((k, y) => { for (let i = 0; i < 16; i++) out += `<circle cx="${i + .5}" cy="${y + 1.5}" r="${p[k] ? { x: .36, o: .2 }[p[k][i]] || .07 : .07}"/>`; });
  return `<svg class="dots" viewBox="0 0 16 6" aria-hidden="true">${out}</svg>`;
}
for (const p of programmes) {
  const li = p.li = document.createElement('li');
  li.innerHTML = `<div class="row">
      <time>${clock(p.from)} to ${clock(p.to)}<em></em></time>
      <div class="words"><h3><button type="button" aria-expanded="false" aria-controls="${p.id}">${p.name}</button></h3><p>${p.about} With ${p.host}.</p></div>
      ${dots(p)}
      <button class="round" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></button>
    </div>
    <div class="more" id="${p.id}"><div><table><caption>Played last time</caption>${p.songs.map(s => `<tr>${s.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div></div>`;
  const name = li.querySelector('h3 button');
  name.onclick = () => name.setAttribute('aria-expanded', li.classList.toggle('open'));
  li.querySelector('.round').onclick = () => {
    if (band.on && current === p) return stop();
    live = p === programmeAt(hourNow()); at = live ? hourNow() : p.from + .5; current = p; start();
  };
  $('programmes').append(li);
}

// ---------- The loudspeaker: bass moves the middle, treble moves the edge ----------
const RINGS = 13, energy = Array(RINGS + 1).fill(0), peak = [], grille = $('grille'), ink = grille.getContext('2d');
function speaker() {
  const size = grille.clientWidth * devicePixelRatio; if (!size) return;
  if (grille.width !== Math.round(size)) grille.width = grille.height = Math.round(size);
  const c = grille.width / 2, gap = c / (RINGS + .75);
  ink.clearRect(0, 0, grille.width, grille.height);
  for (const [color, shift] of [['#ffffff', gap * .07], ['#1b1816', 0]]) {
    ink.fillStyle = color; ink.beginPath();
    for (let k = 0; k <= RINGS; k++) {
      const n = k ? k * 6 : 1, r = gap * (.27 + .19 * energy[k]);
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2, x = c + Math.cos(a) * k * gap, y = c + Math.sin(a) * k * gap + shift; ink.moveTo(x + r, y); ink.arc(x, y, r, 0, 7); }
    }
    ink.fill();
  }
}

const wave = $('wave'), pen = wave.getContext('2d');
let spectrum, curve, reach = .1, running = false;
function listen() {
  const m = band.meter, on = band.on && m;
  if (on) {
    spectrum ||= new Uint8Array(m.frequencyBinCount); curve ||= new Uint8Array(1024);
    m.getByteFrequencyData(spectrum);
    const bin = f => Math.round(f / (m.context.sampleRate / 2) * spectrum.length);
    for (let k = 0; k <= RINGS; k++) {
      const a = bin(45 * 200 ** (k / (RINGS + 1))), b = Math.max(a + 1, bin(45 * 200 ** ((k + 1) / (RINGS + 1))));
      let v = 0; for (let j = a; j < b; j++) v = Math.max(v, spectrum[j] / 255);
      peak[k] = Math.max(.12, (peak[k] || 0) * .996, v);
      const want = (v / peak[k]) ** 3;
      energy[k] += (want - energy[k]) * (want > energy[k] ? .5 : .14);
    }
    const head = current.li.querySelector('.head'); if (!calm.matches) head.setAttribute('x', Math.max(0, band.column));
  } else energy.forEach((e, k) => energy[k] = e < .004 ? 0 : e * .85);
  if (!document.body.classList.contains('away') && !(calm.matches && on)) speaker();

  if (wave.clientWidth && document.body.classList.contains('away')) {
    const w = wave.width = wave.clientWidth * devicePixelRatio, h = wave.height = wave.clientHeight * devicePixelRatio;
    pen.strokeStyle = '#f7f3ea'; pen.lineWidth = 2 * devicePixelRatio; pen.beginPath();
    if (on) { m.getByteTimeDomainData(curve); let top = .06; for (const c of curve) top = Math.max(top, Math.abs(c / 128 - 1)); reach = Math.max(top, reach * .98); for (let i = 0; i < 1024; i += 2) pen.lineTo(i / 1023 * w, h / 2 + (curve[i] / 128 - 1) / reach * (h / 2 - 3)); }
    else { pen.moveTo(0, h / 2); pen.lineTo(w, h / 2); }
    pen.stroke();
  }
  if (on || energy.some(Boolean)) requestAnimationFrame(listen); else running = false;
}
function run() { if (!running) { running = true; requestAnimationFrame(listen); } }

// The small player takes over when the radio has scrolled out of sight
new IntersectionObserver(([e]) => {
  document.body.classList.toggle('away', !e.isIntersecting);
  $('player').classList.toggle('kept', !e.isIntersecting && (band.on || $('player').classList.contains('kept')));
  run();
}).observe($('radio'));

setInterval(() => {
  if (!live) return;
  at = hourNow(); const p = programmeAt(at), changed = p !== current; current = p;
  if (changed && band.on) band.play(p);
  show();
}, 20000);
show(); speaker();
addEventListener('resize', speaker);
