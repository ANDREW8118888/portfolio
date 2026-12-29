// Floor plans, drawn from measurements. Units are centimetres, north is up.
const svg = (name, attrs, parent) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  if (parent) parent.append(el);
  return el;
};

// ---------- House in Gränna ----------

// A wall is a rectangle with openings along its length: [from, to, kind]
const walls = [
  { x: -40, y: -40, w: 1300, h: 40, open: [[110, 490, 'window']] },
  { x: -40, y: 1030, w: 1300, h: 40, open: [[80, 260, 'window'], [445, 535, 'window'], [868, 972, 'door']] },
  { x: -40, y: 0, w: 40, h: 1030, open: [[190, 400, 'window']] },
  { x: 1220, y: 0, w: 40, h: 1030, open: [[70, 300, 'window'], [600, 740, 'window']] },
  { x: 600, y: 0, w: 20, h: 1030, open: [[585, 680, 'gap'], [770, 850, 'gap']] },
  { x: 0, y: 690, w: 600, h: 20, open: [[100, 185, 'gap']] },
  { x: 360, y: 710, w: 20, h: 320, open: [] },
];

function drawWall(g, { x, y, w, h, open }) {
  const flat = w > h, start = flat ? x : y, end = flat ? x + w : y + h;
  const rect = (a, b, cls) => svg('rect', flat ? { x: a, y, width: b - a, height: h, class: cls } : { x, y: a, width: w, height: b - a, class: cls }, g);
  let at = start;
  for (const [a, b, kind] of open) {
    rect(at, a, 'wall');
    if (kind === 'window') {
      rect(a, b, 'glass');
      const m = flat ? y + h / 2 : x + w / 2;
      svg('path', { d: flat ? `M${a} ${m}H${b}` : `M${m} ${a}V${b}`, class: 'thin' }, g);
    }
    at = b;
  }
  rect(at, end, 'wall');
}

// Position, target and lens are the same as for the photographs
const views = [
  { id: 'bench', name: 'Living room', at: [355, 615], to: [310, 0], lens: 27, text: 'The bench runs the full six metres of the north wall. It is seating, storage and the way to the view.' },
  { id: 'table', name: 'The round table', at: [475, 445], to: [255, 165], lens: 42, text: 'Afternoon sun comes in low from the west and reaches the table around four in October.' },
  { id: 'kitchen', name: 'Kitchen', at: [845, 630], to: [918, 0], lens: 27, text: 'Everything tall is gathered in one green cupboard, so the rest of the wall can stay open.' },
  { id: 'door', name: 'Hall', at: [858, 500], to: [858, 1030], lens: 33, text: 'Looking south to the front door. The same thin copper line marks every entrance we make.' },
];

function cone({ at: [x, y], to, lens }) {
  const dir = Math.atan2(to[1] - y, to[0] - x), half = Math.atan(18 / lens), r = 235;
  const p = a => `${x + r * Math.cos(a)} ${y + r * Math.sin(a)}`;
  return `M${x} ${y}L${p(dir - half)}A${r} ${r} 0 0 1 ${p(dir + half)}Z`;
}

function drawHouse(target, choose) {
  const s = svg('svg', { viewBox: '-42 -330 1304 1402', role: 'group', 'aria-label': 'Floor plan. Choose a viewpoint to see the room.' }, target);
  svg('path', { d: 'M610 -4000V-92', class: 'pin' }, s);

  const f = svg('g', {}, s), box = (x, y, w, h, cls = 'furn') => svg('rect', { x, y, width: w, height: h, class: cls }, f);
  const round = (cx, cy, r, cls = 'furn') => svg('circle', { cx, cy, r, class: cls }, f), line = (d, cls = 'thin') => svg('path', { d, class: cls }, f);
  // living room
  box(0, 0, 600, 52); box(112, 5, 318, 42); round(310, 230, 55); round(225, 260, 17); round(385, 198, 17); round(310, 230, 21, 'dash');
  // kitchen
  box(620, 0, 106, 62); line('M673 0V62M620 0L726 62M726 0L620 62'); box(727, 0, 493, 64); box(1020, 14, 64, 36); line('M1052 4V24');
  box(790, 168, 320, 72); round(1020, 275, 17); round(910, 278, 17); line('M727 24H1160', 'dash');
  // hall
  box(660, 994, 162, 34); line('M868 1030V926A104 104 0 0 1 972 1030');
  // bedroom
  box(2, 800, 205, 160); box(10, 812, 46, 62); box(10, 886, 46, 62); line('M78 800V960'); box(296, 800, 62, 228); line('M296 914H358M327 800V1028');
  // bathroom
  box(382, 712, 90, 90); line('M382 712L472 802M472 712L382 802'); box(382, 858, 52, 38); round(446, 877, 19); box(382, 938, 46, 64); round(405, 970, 14);
  // door swings
  line('M100 710V795A85 85 0 0 0 185 710'); line('M620 770H700A80 80 0 0 1 620 850');

  walls.forEach(w => drawWall(s, w));
  for (const [t, x, y] of [['Living', 38, 600], ['Kitchen', 1194, 480], ['Hall', 1194, 860], ['Bedroom', 24, 1006], ['Bath', 576, 1006]])
    svg('text', { x, y, class: 'room', 'text-anchor': x > 500 ? 'end' : 'start' }, s).textContent = t;

  views.forEach((v, i) => {
    const g = svg('g', { class: 'view', role: 'button', tabindex: 0, 'aria-label': v.name }, s);
    svg('path', { d: cone(v) }, g);
    svg('circle', { cx: v.at[0], cy: v.at[1], r: 17 }, g);
    svg('circle', { cx: v.at[0], cy: v.at[1], r: 62, class: 'hit' }, g);
    g.addEventListener('click', () => choose(i));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(i); } });
  });
}

// ---------- Other houses: small plans, each turned to its real angle ----------

const others = [
  { name: 'Apartment, Jönköping', note: 'Three rooms made into two. 2024', turn: -14,
    walls: 'M0 0H50M150 0H240M340 0H420V330H350M280 330H240V230H170M70 230H0V160M0 80V0M240 0V70M240 150V230M240 230H330M400 230H420', glass: 'M50 0H150M240 0H340M70 230H170M0 80V160', thin: 'M280 90H340V190H280ZM30 60H70V170H30Z' },
  { name: 'Reading room, Hjo', note: 'One table, eight chairs, 900 books. 2024', turn: 21,
    walls: 'M0 0H40M250 0H290V230H190M130 230H0V0M0 40H40V190H0M290 40H250V190H290', glass: 'M40 0H250', thin: 'M95 90H195V140H95Z' },
  { name: 'Cabin, Visingsö', note: 'Heated by one stove. 2023', turn: -32,
    walls: 'M0 0H90M190 0H330V60M330 140V200H210M150 200H0V130M0 60V0M210 0V60M210 120V200', glass: 'M90 0H190M330 60V140M0 60V130', thin: 'M0 200V290H330V200M40 200V290M80 200V290M120 200V290M160 200V290M200 200V290M240 200V290M280 200V290M92 84H128V120H92Z' },
  { name: 'Boathouse, Hästholmen', note: 'A sleeping loft over the water. 2022', turn: 8,
    walls: 'M0 360V0H40M160 0H200V360H140M60 360H0M0 190H70M130 190H200', glass: 'M40 0H160', thin: 'M100 30C135 60 140 130 125 175H75C60 130 65 60 100 30Z' },
];

function drawOthers(list) {
  for (const o of others) {
    const li = document.createElement('li');
    const s = svg('svg', { viewBox: '-300 -330 600 600', 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid meet' }, li);
    const g = svg('g', { transform: `rotate(${o.turn})` }, s), inner = svg('g', {}, g);
    svg('path', { d: o.glass, class: 'thin' }, inner);
    if (o.thin) svg('path', { d: o.thin, class: 'thin' }, inner);
    svg('path', { d: o.walls, fill: 'none', stroke: 'currentColor', 'stroke-width': 13, 'stroke-linecap': 'square' }, inner);
    li.insertAdjacentHTML('beforeend', `<strong>${o.name}</strong>${o.note}`);
    list.append(li);
    const b = inner.getBBox();
    inner.setAttribute('transform', `translate(${-b.x - b.width / 2} ${-b.y - b.height / 2})`);
    const top = g.getBoundingClientRect().top, m = s.getScreenCTM();
    svg('path', { d: `M0 -330V${(top - m.f) / m.d - 26}`, class: 'pin', style: 'stroke-width:4' }, s);
  }
}
