// Sample data, written for this prototype. Not real measurements.
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const water = [2, 1, 2, 4, 7, 11, 16, 17, 14, 10, 7, 4];
const air = [-2, -2, 1, 6, 11, 15, 18, 17, 13, 8, 3, 0];
const sunset = ['15:40', '16:50', '17:55', '20:05', '21:10', '22:00', '21:50', '20:45', '19:20', '17:55', '15:50', '15:15'];

// name, longitude, latitude, shore, difference from the lake average, wind in m/s
const places = [
  ['Askersund', 14.91, 58.88, 'east', 0, 3],
  ['Motala', 15.02, 58.54, 'east', 1, 5],
  ['Karlsborg', 14.52, 58.53, 'west', 0, 6],
  ['Vadstena', 14.88, 58.45, 'east', 1, 5],
  ['Hjo', 14.29, 58.30, 'west', -1, 7],
  ['Gränna', 14.47, 58.02, 'east', 0, 6],
  ['Habo', 14.11, 57.91, 'west', 0, 4],
  ['Jönköping', 14.21, 57.765, 'east', 1, 4],
];

// The shoreline, simplified to a few points
const shore = [[14.91, 58.88], [14.90, 58.80], [14.86, 58.72], [14.93, 58.63], [14.93, 58.57], [15.02, 58.54], [14.90, 58.50], [14.87, 58.44], [14.74, 58.38], [14.65, 58.29], [14.63, 58.20], [14.56, 58.11], [14.47, 58.02], [14.36, 57.92], [14.28, 57.81], [14.18, 57.785], [14.13, 57.84], [14.11, 57.92], [14.14, 58.03], [14.20, 58.15], [14.28, 58.29], [14.42, 58.42], [14.52, 58.53], [14.62, 58.63], [14.74, 58.72], [14.84, 58.80]];
const island = [[14.42, 58.10], [14.40, 58.04], [14.32, 57.98], [14.32, 58.03], [14.37, 58.08]];

const $ = id => document.getElementById(id);
const xy = ([lon, lat]) => [(lon - 14.10) * 320, (58.89 - lat) * 503];

// Closed smooth curve through the points
function curve(points) {
  const p = points.map(xy), n = p.length, at = i => p[(i + n) % n];
  let d = `M${p[0]}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c}`;
  }
  return d + 'Z';
}

// Pale ice at 0 degrees, green summer water at 18
function colour(t) {
  const stops = [[219, 231, 236], [146, 198, 207], [88, 180, 168]];
  const x = Math.max(0, Math.min(1, t / 18)) * 2, i = Math.min(1, Math.floor(x));
  return `rgb(${stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * (x - i)))})`;
}

let place = 7, month = 11;
const temperature = () => Math.max(0, water[month] + places[place][4]);
const degrees = t => `${t < 0 ? '\u2212' : ''}${Math.abs(t)}°`;

function draw() {
  const [name, , , , , wind] = places[place];
  $('place').textContent = name;
  $('water').textContent = degrees(temperature());
  $('air').textContent = degrees(air[month]);
  $('wind').textContent = `${wind} m/s`;
  $('sunset').textContent = sunset[month];
  document.body.style.setProperty('--water', colour(temperature()));
  document.querySelectorAll('.lake button').forEach((b, i) => b.setAttribute('aria-pressed', i === place));
  document.querySelectorAll('.year button').forEach((b, i) => b.setAttribute('aria-pressed', i === month));
}

$('shore').setAttribute('d', curve(shore));
$('island').setAttribute('d', curve(island));

places.forEach((p, i) => {
  const b = document.createElement('button'), [x, y] = xy([p[1], p[2]]);
  b.textContent = p[0];
  b.className = p[3];
  b.style.left = `${x / 3}%`;
  b.style.top = `${y / 5.6}%`;
  b.onclick = () => { place = i; draw(); };
  document.querySelector('.lake').append(b);
});

months.forEach((m, i) => {
  const b = document.createElement('button');
  b.setAttribute('aria-label', m);
  b.innerHTML = `${m[0]}<span>${m.slice(1)}</span>`;
  b.onclick = () => { month = i; draw(); };
  document.querySelector('.year').append(b);
});

// Optional start position, for example ?place=4&month=6
const q = new URLSearchParams(location.search);
if (places[q.get('place')]) place = +q.get('place');
if (months[q.get('month')]) month = +q.get('month');
draw();
