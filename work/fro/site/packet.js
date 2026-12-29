// The packet is drawn in millimetres, 80 wide and 120 high, so the screen and the printer use the same picture.
const ruler = document.createElement('canvas').getContext('2d');
const widthAt = (text, font) => { ruler.font = `100px ${font}, serif`; return ruler.measureText(text).width / 100; };
const safe = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let ids = 0;

// Large type that fills the width it is given
function title(name, x, y, w, max, col) {
  const lines = name.trim().split(/\s+/), size = Math.min(max / (lines.length > 1 ? 1.35 : 1), ...lines.map(l => w / widthAt(l, 'Caprasimo')));
  return lines.map((l, i) => `<text x="${x + w / 2}" y="${(y + size * (.76 + i * .92)).toFixed(2)}" text-anchor="middle" font-family="Caprasimo, serif" font-size="${size.toFixed(2)}" fill="${col.ink}">${safe(l)}</text>`).join('');
}

function packetFront(name) {
  const s = spell(name), col = paletteOf(s), id = `f${ids++}`, two = /\s/.test(name.trim());
  return `<svg viewBox="0 0 80 120" xmlns="http://www.w3.org/2000/svg"><clipPath id="${id}"><rect width="80" height="120"/></clipPath><g clip-path="url(#${id})">
    <rect width="80" height="120" fill="${col.bg}"/>
    <g transform="translate(40 ${two ? 82 : 77})">${head(s, 43, col)}</g>
    <rect width="80" height="${two ? 32 : 26}" fill="${col.bg}"/>
    ${title(name, 6, 6.5, 68, 20, col)}</g></svg>`;
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Botanical names bend like this in Latin: Linnea, linneae. Nils, nilsii. Leo, leoi.
function latin(name) {
  const n = name.toLowerCase().replace(/\s+/g, '');
  if (!/^[a-zà-ÿ]+$/.test(n)) return `Nomen ${name}`;
  return `Nomen ${n}${n.endsWith('a') ? 'e' : /([eiouyåäö]|er)$/.test(n) ? 'i' : 'ii'}`;
}

function packetBack(name) {
  const s = spell(name), col = paletteOf(s), raw = [...name].filter(c => /[\p{L}\p{N}]/u.test(c));
  const first = 2 + letters.indexOf(s[0]) % 3, bloom = first + 3, long = Math.min(9 - bloom, 1 + s.filter(c => vowels.includes(c)).length);
  const step = Math.min(11, 68 / s.length), t = (x, y, text, more = '') => `<text x="${x}" y="${y}" font-family="Familjen, sans-serif" font-size="3.7" fill="${col.ink}" ${more}>${safe(text)}</text>`;
  const row = (y, label, value) => t(6, y, label) + t(30, y, value);
  return `<svg viewBox="0 0 80 120" xmlns="http://www.w3.org/2000/svg"><rect width="80" height="120" fill="${col.bg}"/>
    ${s.map((c, i) => `<path transform="translate(${6 + step * (i + .5)} 22)" d="${petal(c, 12.5, Math.min(12.5, step * 1.45))}" fill="${vowels.includes(c) ? col.b : col.a}"/>${t(6 + step * (i + .5), 29, raw[i].toUpperCase(), 'text-anchor="middle" font-weight="700"')}`).join('')}
    ${t(6, 42, latin(name), 'font-weight="700"')}
    ${row(52, 'Height', `${s.length * 12} cm, twelve a letter`)}
    ${row(58, 'Depth', 'one fingernail')}
    ${row(64, 'Distance', 'one hand apart')}
    ${row(70, 'Water', 'when you think of the person')}
    ${months.map((m, i) => { const x = 6 + i * 5.72, sow = i >= first && i < first + 2, fl = i >= bloom && i <= bloom + long; return `<rect x="${x}" y="82" width="5" height="9" fill="${sow ? col.leaf : fl ? col.a : col.ink}" ${sow || fl ? '' : 'opacity=".14"'}/>${t(x + 2.5, 96, m[0], 'text-anchor="middle"')}`; }).join('')}
    <rect x="6" y="102" width="3.4" height="3.4" fill="${col.leaf}"/>${t(11, 105, 'Sow outside')}<rect x="38" y="102" width="3.4" height="3.4" fill="${col.a}"/>${t(43, 105, 'In flower')}
    ${t(6, 114, 'Frö, Hoppets torg, Jönköping')}</svg>`;
}

// One A4 page: front and back side by side, with flaps to glue
function printSheet(name) {
  const col = paletteOf(spell(name)), inner = s => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return `<svg viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">
    <path d="M100 60V42q0-4 4-4h72q4 0 4 4V60M180 60l10 5v110l-10 5M20 180l4 12h72l4-12" fill="${col.bg}" stroke="#000" stroke-width=".25"/>
    <g transform="translate(20 60)">${inner(packetFront(name))}</g><g transform="translate(100 60)">${inner(packetBack(name))}</g>
    <path d="M20 60V180M20 60H100M100 180H180" stroke="#000" stroke-width=".25"/>
    <path d="M100 60V180M100 60H180M180 60V180M20 180H100" stroke="#000" stroke-width=".25" stroke-dasharray="2 1.5"/>
    <text x="20" y="214" font-family="Familjen, sans-serif" font-size="4.2">Cut along the outside. Fold every dashed line backwards.</text>
    <text x="20" y="221" font-family="Familjen, sans-serif" font-size="4.2">Glue the narrow side and the bottom. Fill the packet, then close the top.</text></svg>`;
}
