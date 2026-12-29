const word = document.getElementById('word');
const volume = document.getElementById('volume');

// Volume 0 to 1 sets the weight (100 to 900) and the width (62 to 125)
function set(level) {
  word.style.fontVariationSettings = `"wght" ${100 + 800 * level}, "wdth" ${62 + 63 * level}`;
}

// Size the word so that full volume fills the line exactly
function fit() {
  const now = volume.value / 100;
  word.style.width = 'max-content';
  word.style.fontSize = '100px';
  set(1);
  word.style.fontSize = 100 * (volume.parentElement.clientWidth / word.getBoundingClientRect().width) + 'px';
  set(now);
}

volume.addEventListener('input', () => { cancelAnimationFrame(frame); set(volume.value / 100); });
addEventListener('resize', fit);

// Turn the volume up once when the page opens
let frame;
document.fonts.load('900 100px Archivo').then(() => {
  fit();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const start = performance.now() + 300;
  (function step(t) {
    const x = Math.max(0, Math.min(1, (t - start) / 1800));
    const level = x * x * (3 - 2 * x);
    volume.value = level * 100;
    set(level);
    if (x < 1) frame = requestAnimationFrame(step);
  })(performance.now());
});
