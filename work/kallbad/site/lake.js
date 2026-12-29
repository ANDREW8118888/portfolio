// Sample data, written for this concept. Not real measurements.
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const lengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const water = [2.2, 1.4, 1.8, 3.8, 7.4, 12.6, 17.2, 17.8, 14.4, 10.4, 6.8, 3.9]; // lake average in the middle of each month

// Difference from the average, and the days when wind brought cold water up: [day, degrees lost, days it lasted]
const towns = [
  { name: 'Askersund', lon: 14.91, lat: 58.88, more: .9, cold: [[196, 1.6, 4]] },
  { name: 'Motala', lon: 15.02, lat: 58.54, more: .3, cold: [[178, 4.1, 3], [226, 3.2, 4]] },
  { name: 'Karlsborg', west: true, lon: 14.52, lat: 58.53, more: .1, cold: [[204, 6.4, 3], [240, 2.4, 5]] },
  { name: 'Vadstena', lon: 14.88, lat: 58.45, more: .5, cold: [[181, 2.6, 4], [229, 4.6, 3]] },
  { name: 'Hjo', west: true, lon: 14.29, lat: 58.30, more: -1.0, cold: [[172, 3.4, 4], [207, 7.6, 4], [251, 3.4, 4]] },
  { name: 'Gränna', lon: 14.47, lat: 58.02, more: -.3, cold: [[188, 5.2, 3], [234, 5.8, 3]] },
  { name: 'Habo', west: true, lon: 14.11, lat: 57.91, more: .2, cold: [[211, 4.4, 4]] },
  { name: 'Jönköping', lon: 14.21, lat: 57.785, more: .8, cold: [[166, 2.8, 4], [201, 5.6, 3], [243, 2.2, 5]] },
];

// The shoreline, simplified to a few points
const shore = [[14.91, 58.88], [14.90, 58.80], [14.86, 58.72], [14.93, 58.63], [14.93, 58.57], [15.02, 58.54], [14.90, 58.50], [14.87, 58.44], [14.74, 58.38], [14.65, 58.29], [14.63, 58.20], [14.56, 58.11], [14.47, 58.02], [14.36, 57.92], [14.28, 57.81], [14.18, 57.785], [14.13, 57.84], [14.11, 57.92], [14.14, 58.03], [14.20, 58.15], [14.28, 58.29], [14.42, 58.42], [14.52, 58.53], [14.62, 58.63], [14.74, 58.72], [14.84, 58.80]];
const island = [[14.42, 58.10], [14.40, 58.04], [14.32, 57.98], [14.32, 58.03], [14.37, 58.08]];

const middle = lengths.map((n, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0) + n / 2);

function smooth(day) {
  let i = middle.findIndex(m => m > day); if (i < 0) i = 12;
  const at = k => water[(k + 24) % 12], x0 = i ? middle[i - 1] : middle[11] - 365, x1 = i < 12 ? middle[i] : middle[0] + 365;
  const x = (day - x0) / (x1 - x0), [a, b, c, d] = [at(i - 2), at(i - 1), at(i), at(i + 1)];
  return b + x * (c - a + x * (2 * a - 5 * b + 4 * c - d + x * (3 * (b - c) + d - a))) / 2;
}

// Water temperature at the surface, one value for every day
towns.forEach((t, k) => {
  t.curve = Array.from({ length: 365 }, (_, d) => {
    const s = smooth(d);
    let v = s + t.more * (.25 + s / 22) + (Math.sin(d / 4.3 + k * 2) * .3 + Math.sin(d / 9.1 + k * 5) * .6) * (.15 + s / 17);
    for (const [day, lost, long] of t.cold) v -= lost * (d < day ? Math.exp(-(((day - d) / 3.2) ** 2)) : Math.exp(-(((d - day) / (long + 3.5)) ** 2)));
    return Math.max(.2, v);
  });
  t.year = t.curve.map(v => Math.round(v * 10) / 10);
});

// Below the surface: warm water floats in summer, the warmest water sinks in winter
const below = (surface, metres) => 4.2 + (surface - 4.2) * (1 + Math.exp(-15 / 3.4)) / (1 + Math.exp((metres - 15) / 3.4));

const levels = [
  [0, 'The number people tell each other.'],
  [2, 'The end of the ladder on most jetties.'],
  [10, 'On a clear day you can still see the bottom from a boat.'],
  [18, 'In summer the warmth ends here, within a few metres. Divers feel it as a line across the face.'],
  [40, 'Arctic char stay down here until autumn.'],
  [128, 'The deepest point, south of Visingsö. About four degrees in every month, which makes it the warmest place in the lake in February.'],
];

function dateOf(day) {
  let m = 0; while (day >= lengths[m]) day -= lengths[m++];
  return `${day + 1} ${months[m]}`;
}
function today() {
  const now = new Date(), start = lengths.slice(0, now.getMonth()).reduce((a, b) => a + b, 0);
  return Math.min(364, start + Math.min(now.getDate(), lengths[now.getMonth()]) - 1);
}

// Sunset from the position of the sun, in Swedish time
function sunset(day, { lon, lat }) {
  const rad = Math.PI / 180, b = 2 * Math.PI * (day - 80) / 365, tilt = 23.44 * Math.sin(b) * rad;
  const late = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const half = Math.acos((Math.sin(-.833 * rad) - Math.sin(lat * rad) * Math.sin(tilt)) / (Math.cos(lat * rad) * Math.cos(tilt))) / rad / 15;
  const h = 12 + half - late / 60 + 1 - lon / 15 + (day >= 87 && day < 298 ? 1 : 0), m = Math.round(h * 60);
  return `${Math.floor(m / 60)}.${String(m % 60).padStart(2, '0')}`;
}
