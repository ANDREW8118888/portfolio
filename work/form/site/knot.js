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

  // The direction of the tube at every point, as an angle on the page
  const way = p.map((_, i) => { const q = p[(i + 1) % N], o = p[(i + N - 1) % N]; return Math.atan2(q[1] - o[1], q[0] - o[0]); });
  for (const side of [1, -1]) {
    let run = null;
    for (let i = 0; i < N; i++) {
      const u = p[i], v = p[(i + 1) % N];
      let turn = way[(i + 1) % N] - way[i];
      turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
      // Where the tube points straight at the viewer the outline swings round quickly, so it needs more points
      const steps = Math.max(1, Math.ceil(Math.abs(turn) / .1));
      for (let j = 0; j < steps; j++) {
        const f = j / steps, w = way[i] + turn * f, z = u[2] + (v[2] - u[2]) * f;
        const ex = u[0] + (v[0] - u[0]) * f - side * Math.sin(w) * RADIUS, ey = u[1] + (v[1] - u[1]) * f + side * Math.cos(w) * RADIUS;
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
    // Close the loop when it is visible where it begins
    if (run && lines.length) { const at = lines.find(l => Math.hypot(l[0][0] - run[run.length - 1][0], l[0][1] - run[run.length - 1][1]) < .08); if (at) run.push(at[0]); }
  }
  const long = l => l.reduce((t, q, i) => i ? t + Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) : 0, 0);
  return { lines: lines.filter(l => long(l) > .12), box, axis: p };
}
