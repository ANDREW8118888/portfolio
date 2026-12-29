// ---------- Viewer: the plan chooses the photograph ----------
const photos = document.getElementById('photos');
views.forEach(v => {
  const img = new Image();
  img.src = `img/${v.id}.webp`;
  img.alt = `${v.name}. ${v.text}`;
  photos.append(img);
});

function choose(i) {
  document.querySelectorAll('.view').forEach((g, k) => g.setAttribute('aria-pressed', k === i));
  [...photos.children].forEach((img, k) => { img.classList.toggle('on', k === i); img.setAttribute('aria-hidden', k !== i); });
  document.getElementById('viewname').textContent = views[i].name;
  document.getElementById('viewtext').textContent = views[i].text;
}

drawHouse(document.getElementById('plan'), choose);
drawOthers(document.getElementById('others'));
choose(2);

// ---------- Needle: hangs from the top edge and grows down the page ----------
const needle = document.getElementById('needle');
const title = document.querySelector('h1');
const ground = document.getElementById('contact');

function hang() {
  const vh = innerHeight, box = title.getBoundingClientRect(), onAxis = innerWidth > 760;
  const start = onAxis ? .3 : .24;
  // Full height exactly when the green ground comes into view, so the two lines meet
  const done = Math.min(1, scrollY / Math.max(1, ground.offsetTop - vh));
  let length = vh * (start + (1 - start) * done);
  // Never touch the name: draw back as it rises, return once it has passed
  if (onAxis) length = box.bottom > 0 ? Math.min(length, box.top - vh * .04) : Math.min(length, -box.bottom);
  needle.style.height = Math.max(0, length) + 'px';
}
addEventListener('scroll', hang, { passive: true });
addEventListener('resize', hang);
hang();
