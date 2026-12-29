// The same knot that was used for the photographs, as numbers.
// It is a tube around one closed curve, so an outline can be calculated for any angle.
const RADIUS = .5;   // of the tube, in units
let CM;              // centimetres per unit, set so that the piece is 24 cm tall
const N = 420;

const knot = (() => {
  const [a, b, c] = [64, 14, 24].map(d => d * Math.PI / 180), pts = [];
  for (let i = 0; i < N; i++) {
    const t = 2 * Math.PI * i / N;
    let x = Math.sin(t) + 2 * Math.sin(2 * t), y = Math.cos(t) - 2 * Math.cos(2 * t), z = -1.25 * Math.sin(3 * t);
    [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
    [x, z] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)];
    [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)];
    pts.push([x, y, z]);
  }
  const mid = k => (Math.min(...pts.map(p => p[k])) + Math.max(...pts.map(p => p[k]))) / 2;
  const low = Math.min(...pts.map(p => p[2])) - RADIUS, mx = mid(0), my = mid(1);
  CM = 24 / (Math.max(...pts.map(p => p[2])) + RADIUS - low);
  return pts.map(([x, y, z]) => [x - mx, y - my, z - low]);
})();

// Each view returns [right, up, towards the viewer]
const look = {
  front: ([x, y, z]) => [x, z, -y],
  side: ([x, y, z]) => [y, z, x],
  top: ([x, y, z]) => [x, y, z],
};

function outline(view, angle) {
  const s = Math.sin(angle), c = Math.cos(angle);
  const p = knot.map(([x, y, z]) => look[view]([x * c - y * s, x * s + y * c, z]));
  const box = [Infinity, Infinity, -Infinity, -Infinity], lines = [];
  for (const [x, y] of p) { box[0] = Math.min(box[0], x - RADIUS); box[1] = Math.min(box[1], y - RADIUS); box[2] = Math.max(box[2], x + RADIUS); box[3] = Math.max(box[3], y + RADIUS); }

  for (const side of [1, -1]) {
    let run = null, first = null;
    for (let i = 0; i <= N; i++) {
      const [x, y, z] = p[i % N], q = p[(i + 1) % N], o = p[(i + N - 1) % N];
      const dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1;
      const ex = x - side * dy / l * RADIUS, ey = y + side * dx / l * RADIUS;
      // Hidden when another part of the tube lies between this point and the viewer
      let hidden = false;
      for (let k = 0; k < N && !hidden; k++) {
        const h = p[k], d = (h[0] - ex) ** 2 + (h[1] - ey) ** 2;
        if (d < .235 && h[2] + Math.sqrt(.25 - d) > z + .02) hidden = true;
      }
      if (hidden) { run = null; continue; }
      if (!run) lines.push(run = []);
      run.push([ex, ey]);
    }
  }
  return { lines, box, axis: p };
}
