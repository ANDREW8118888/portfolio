// A small band made of oscillators and noise. No recordings are used.
const band = (() => {
  let ctx, master, meter, room, noise, timer, show, step = 0, next = 0, begun = 0, level = .7;
  const hz = n => 440 * 2 ** ((n - 69) / 12);

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -12; limit.ratio.value = 6;
    meter = ctx.createAnalyser(); meter.fftSize = 2048; meter.smoothingTimeConstant = .6;
    master.connect(limit); limit.connect(meter); meter.connect(ctx.destination);

    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // The room is noise that fades away over three seconds
    const n = ctx.sampleRate * 3, tail = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const t = tail.getChannelData(c); for (let i = 0; i < n; i++) t[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    room = ctx.createConvolver(); room.buffer = tail;
    const wet = ctx.createGain(); wet.gain.value = .3; room.connect(wet); wet.connect(master);
  }

  function env(t, peak, attack, length) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + length);
    return g;
  }
  function tone(type, f, t, length, peak, { attack = .004, cut = 0, to = 0, detune = 0, wet = false } = {}) {
    const o = ctx.createOscillator(), g = env(t, peak, attack, length); let out = o;
    o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune; if (to) o.frequency.exponentialRampToValueAtTime(to, t + .09);
    if (cut) { out = ctx.createBiquadFilter(); out.type = 'lowpass'; out.Q.value = 3; out.frequency.setValueAtTime(cut, t); out.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .25), t + length); o.connect(out); }
    out.connect(g); g.connect(master); if (wet) g.connect(room);
    o.start(t); o.stop(t + length + .05);
  }
  function hiss(t, length, peak, type, f, wet) {
    const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = env(t, peak, .001, length);
    s.buffer = noise; q.type = type; q.frequency.value = f; s.connect(q); q.connect(g); g.connect(master); if (wet) g.connect(room);
    s.start(t, Math.random() * .5); s.stop(t + length + .05);
  }

  function beat(t, sixteenth) {
    const p = show, i = step % 16, bar = Math.floor(step / 16), chord = p.chords[bar % p.chords.length];
    const hit = k => p[k] ? { x: 1, o: .4 }[p[k][i]] || 0 : 0;
    let v;
    if (i === 0 && p.pad) chord.forEach((n, k) => [-7, 7].forEach(c => tone('sawtooth', hz(p.root + 12 + n), t + k * .02, sixteenth * 19, .035 * p.pad, { attack: sixteenth * 5, cut: 900, detune: c, wet: true })));
    if (v = hit('keys')) chord.forEach((n, k) => { tone('triangle', hz(p.root + 24 + n), t + k * .006, .5, .075 * v, { wet: true }); tone('sine', hz(p.root + 36 + n), t, .16, .025 * v); });
    if (v = hit('bass')) tone('sawtooth', hz(p.root - 12 + chord[0] + (p.octave && i % 4 === 2 ? 12 : 0)), t, sixteenth * 1.8, .34 * v, { cut: 700 });
    if (v = hit('kick')) tone('sine', 150, t, .32, .8 * v, { to: 46 });
    if (v = hit('snare')) { hiss(t, .17, .34 * v, 'bandpass', 1900, true); tone('triangle', 190, t, .1, .2 * v, { to: 120 }); }
    if (v = hit('hat')) hiss(t, i % 4 === 2 ? .09 : .04, .13 * v, 'highpass', 8000);
  }

  function plan() {
    const sixteenth = 15 / show.bpm;
    if (next < ctx.currentTime) next = ctx.currentTime + .05;
    while (next < ctx.currentTime + .25) { beat(next, sixteenth); next += sixteenth; step++; }
  }
  // Quiet programmes are quieter, but never so quiet that they seem broken
  const target = () => level * level * (.8 + .9 * show.loud);
  const fade = (v, s) => { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(v, ctx.currentTime, s); };

  return {
    get on() { return !!timer; },
    get meter() { return meter; },
    // Which sixteenth of the bar you are hearing now
    get column() { return timer ? Math.max(0, Math.floor((ctx.currentTime - begun) / (15 / show.bpm))) % 16 : -1; },
    // The noise between two stations
    crackle(amount) { if (timer) hiss(ctx.currentTime, .16, amount * level, 'bandpass', 1400 + Math.random() * 2200); },
    async play(p) {
      if (!ctx) build();
      show = p; step = 0;
      await ctx.resume();
      begun = next = ctx.currentTime + .08; clearInterval(timer); timer = setInterval(plan, 60); plan(); fade(target(), .05);
    },
    stop() { clearInterval(timer); timer = null; if (ctx) fade(0, .08); },
    volume(v) { level = v; if (timer) fade(target(), .03); },
  };
})();
