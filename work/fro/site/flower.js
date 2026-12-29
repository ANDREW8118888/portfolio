// A flower is a name written in petals. Every letter has its own petal, and each petal
// borrows something from its letter: O is round, Y splits in two, W has three teeth.
// Points run from the base (0) to the tip (1). A third value marks a sharp corner.
const half = {
  A: [[.05, 0], [.19, .2], [.235, .42], [.14, .76], [0, 1.03, 1]],
  B: [[.05, 0], [.18, .16], [.2, .32], [.12, .47], [.24, .62], [.25, .82], [.12, .98], [0, 1]],
  E: [[.05, 0], [.12, .34], [.27, .56], [.29, .74], [.15, .79, 1], [.15, .93], [0, 1.03]],
  F: [[.04, 0], [.13, .4], [.27, .82], [.22, .97], [.135, .8, 1], [.08, 1.01], [0, .84, 1]],
  H: [[.1, 0], [.19, .18], [.1, .5], [.2, .8], [.19, .97], [0, .98]],
  I: [[.03, 0], [.07, .45], [.095, .86], [0, 1.05]],
  K: [[.05, 0], [.1, .28], [.24, .44, 1], [.11, .56, 1], [.23, .76, 1], [.1, .83, 1], [0, 1.06, 1]],
  M: [[.05, 0], [.16, .38], [.28, .72], [.23, .95], [.1, .98], [0, .8, 1]],
  O: [[.04, 0], [.07, .2], [.25, .44], [.31, .7], [.19, .95], [0, 1.02]],
  P: [[.028, 0], [.04, .42], [.09, .53], [.215, .68], [.21, .88], [.1, 1], [0, 1.02]],
  Q: [[.05, 0], [.2, .22], [.28, .46], [.21, .7], [.07, .83], [.035, .94], [0, 1.1, 1]],
  R: [[.05, 0], [.1, .16], [.25, .38], [.23, .57], [.12, .68], [.17, .86], [0, 1.01]],
  T: [[.04, 0], [.055, .42], [.11, .64], [.31, .75], [.31, .9], [0, .96]],
  U: [[.11, 0], [.19, .3], [.2, .72], [.13, .96], [0, 1]],
  V: [[.02, 0], [.14, .5], [.27, 1.02, 1], [0, .76, 1]],
  W: [[.04, 0], [.17, .45], [.3, .94, 1], [.15, .78, 1], [0, 1.03, 1]],
  X: [[.07, 0], [.21, .2], [.06, .47], [.23, .76], [.16, .96], [0, .92]],
  Y: [[.04, 0], [.08, .36], [.24, .72], [.22, .97], [.1, .92], [0, .5, 1]],
};
const whole = {
  C: [[-.05, 0], [-.22, .24], [-.26, .55], [-.12, .88], [.18, 1.02, 1], [.09, .76], [.03, .5], [.07, .22], [.05, 0]],
  D: [[-.05, 0], [-.11, .3], [-.12, .97, 1], [.13, .93], [.27, .62], [.21, .26], [.05, 0]],
  G: [[-.05, 0], [-.21, .32], [-.25, .68], [-.06, .98], [.21, .88], [.23, .64, 1], [.09, .6], [.12, .36], [.05, 0]],
  J: [[-.03, 0], [-.05, .4], [-.03, .68], [-.12, .8], [-.26, .74, 1], [-.2, .94], [.02, 1.03], [.14, .82], [.09, .4], [.03, 0]],
  L: [[-.04, 0], [-.13, .3], [-.11, .64], [.04, .9], [.27, 1.02, 1], [.25, .64], [.17, .28], [.04, 0]],
  N: [[-.05, 0], [-.16, .4], [-.21, 1.03, 1], [.21, .75, 1], [.17, .34], [.05, 0]],
  S: [[-.04, 0], [-.21, .2], [-.12, .47], [-.2, .74], [.02, 1.03, 1], [.2, .8], [.1, .5], [.2, .24], [.04, 0]],
  Z: [[-.05, 0], [-.2, .32, 1], [-.06, .4, 1], [-.2, .74, 1], [.02, 1.05, 1], [.21, .66, 1], [.07, .59, 1], [.21, .26, 1], [.05, 0]],
};
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ';
const vowels = 'AEIOUYÅÄÖ';
const dots = { Å: 1, Ä: 2, Ö: 2 };

function outline(letter) {
  const base = { Å: 'A', Ä: 'A', Ö: 'O' }[letter] || letter;
  if (whole[base]) return whole[base];
  const h = half[base];
  return [...h.map(([x, y, c]) => [-x, y, c]), ...h.slice(0, -1).reverse()];
}

// A smooth line through the points that stops at every corner. L is length, W is width.
function petal(letter, L, W = L) {
  const p = outline(letter).map(([x, y, c]) => [x * W, -y * L, c]), n = p.length;
  const f = v => v.toFixed(1);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const b = p[i], c = p[i + 1], a = b[2] || !i ? b : p[i - 1], e = c[2] || i === n - 2 ? c : p[i + 2];
    d += `C${f(b[0] + (c[0] - a[0]) / 5.5)} ${f(b[1] + (c[1] - a[1]) / 5.5)} ${f(c[0] - (e[0] - b[0]) / 5.5)} ${f(c[1] - (e[1] - b[1]) / 5.5)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + 'Z';
}

// Letters outside this alphabet borrow a petal: é becomes E, and other scripts pick one by their number
function spell(name) {
  return [...name.toUpperCase()].filter(c => /[\p{L}\p{N}]/u.test(c)).map(c => {
    if (letters.includes(c)) return c;
    const plain = c.normalize('NFD')[0];
    return letters.includes(plain) ? plain : letters[c.codePointAt(0) % letters.length];
  });
}

// bg is the ground, ink the text, a for consonants, b for vowels, c for the middle
const palettes = [
  { bg: '#ffc9d9', ink: '#5a0f2e', a: '#e0301e', b: '#ff8a1f', c: '#5a0f2e', leaf: '#1d7a4c' },
  { bg: '#1c46c9', ink: '#fff3d6', a: '#ffd02e', b: '#ff8fb8', c: '#fff3d6', leaf: '#5fc98a' },
  { bg: '#ffd034', ink: '#35155e', a: '#6d38d0', b: '#f2542d', c: '#35155e', leaf: '#13804e' },
  { bg: '#0d5a3f', ink: '#ffe9ef', a: '#ff9cc4', b: '#ffe9ef', c: '#ffc31f', leaf: '#7cc35b' },
  { bg: '#b9e2fb', ink: '#4a1235', a: '#ff5f1f', b: '#ffc928', c: '#4a1235', leaf: '#1d7a4c' },
  { bg: '#f4592f', ink: '#fff6e6', a: '#fff6e6', b: '#ffc0d4', c: '#ffcf33', leaf: '#0d4a3a' },
  { bg: '#cdbcf7', ink: '#1b2070', a: '#2a36c4', b: '#ff5a3c', c: '#ffd93b', leaf: '#11724a' },
  { bg: '#d9ec7a', ink: '#4b0f45', a: '#cf1d72', b: '#ff93bd', c: '#4b0f45', leaf: '#17764a' },
];
const paletteOf = s => palettes[s.reduce((a, c, i) => a + (letters.indexOf(c) + 1) * (i + 2), 3) % palettes.length];

// The head: the name goes round clockwise, as many times as it takes to fill the circle
function head(s, r, col) {
  if (!s.length) return '';
  const times = Math.max(1, Math.ceil(9 / s.length)), N = s.length * times;
  const wide = r * Math.min(1.5, Math.max(.8, 13.5 / N)), gap = r * .012;
  let out = '';
  const ring = (R, W, turn, fill) => {
    for (let k = 0; k < N; k++) {
      const c = s[k % s.length], at = (k + turn) * 360 / N;
      out += `<g transform="rotate(${at.toFixed(2)})"><g class="petal" style="--i:${k}"><path d="${petal(c, R, W)}" fill="${fill(c)}" stroke="${col.bg}" stroke-width="${gap.toFixed(1)}" stroke-linejoin="round"/>${dots[c] ? Array.from({ length: dots[c] }, (_, i) => `<circle cx="${((i - (dots[c] - 1) / 2) * R * .13).toFixed(1)}" cy="${(-R * .74).toFixed(1)}" r="${(R * .042).toFixed(1)}" fill="${col.bg}"/>`).join('') : ''}</g></g>`;
    }
  };
  ring(r, wide, 0, c => vowels.includes(c) ? col.b : col.a);
  ring(r * .56, wide * .5, .5, c => vowels.includes(c) ? col.a : col.b);
  // One seed for every letter, in the spiral that sunflowers use
  const m = r * .19, seeds = Math.max(3, s.length * 3);
  out += `<circle r="${m.toFixed(1)}" fill="${col.c}" stroke="${col.bg}" stroke-width="${gap.toFixed(1)}"/>`;
  for (let i = 0; i < seeds; i++) { const a = i * 2.39996, d = m * .8 * Math.sqrt((i + .4) / seeds); out += `<circle cx="${(d * Math.cos(a)).toFixed(1)}" cy="${(d * Math.sin(a)).toFixed(1)}" r="${(m * .085).toFixed(1)}" fill="${col.bg}"/>`; }
  return out;
}

// The whole plant. It stands on 0,0 and its middle is at height h. The leaves use the last letter,
// and the lowest one starts at from, a share of the height.
function plant(name, h, r, col, from = .12) {
  const s = spell(name); if (!s.length) return '';
  col ||= paletteOf(s);
  const lean = ((letters.indexOf(s[0]) % 7) - 3) / 3 * Math.min(h * .06, r * .16), w = r * .055, last = s[s.length - 1];
  const at = t => [2 * (1 - t) * t * lean * 2.2 + t * t * lean, -h * t];
  let out = `<path class="stem" pathLength="1" d="M0 0Q${(lean * 2.2).toFixed(1)} ${(-h * .5).toFixed(1)} ${lean.toFixed(1)} ${-h}" fill="none" stroke="${col.leaf}" stroke-width="${w.toFixed(1)}" stroke-linecap="round"/>`;
  const leaves = Math.min(4, 1 + Math.floor(s.length / 2)), step = Math.min(.15, (1 - r * .5 / h - from) / leaves);
  for (let i = 0; i < leaves; i++) {
    const t = from + i * step, [x, y] = at(t), side = i % 2 ? 1 : -1, L = r * (.82 - i * .1);
    out += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${side * (58 - i * 5)})"><path class="leaf" style="--i:${i}" d="${petal(last, L, L * .95)}" fill="${col.leaf}" stroke="${col.bg}" stroke-width="${(r * .012).toFixed(1)}"/></g>`;
  }
  return out + `<g class="head" transform="translate(${lean.toFixed(1)} ${-h})">${head(s, r, col)}</g>`;
}
