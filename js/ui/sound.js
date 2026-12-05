/* أصوات بسيطة متولّدة بالـ Web Audio، من غير ملفات. */
(function (root) {
  'use strict';
  const CS = root.CS;

  const Snd = { enabled: true };
  let ctx = null;
  const last = {};

  function audio() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, start, dur, type, vol) {
    const c = ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    const t = c.currentTime + start;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  const SOUNDS = {
    coin: () => { tone(988, 0, 0.09, 'square', 0.035); tone(1319, 0.07, 0.18, 'square', 0.035); },
    door: () => { tone(659, 0, 0.16, 'sine', 0.05); tone(523, 0.12, 0.22, 'sine', 0.05); },
    notify: () => { tone(740, 0, 0.1, 'triangle', 0.07); tone(932, 0.09, 0.14, 'triangle', 0.06); },
    error: () => { tone(220, 0, 0.14, 'sawtooth', 0.05); tone(165, 0.12, 0.22, 'sawtooth', 0.05); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.2, 'triangle', 0.07)),
    click: () => tone(420, 0, 0.04, 'square', 0.025),
    horn: () => { for (const [f, at] of [[392, 0], [466, 0.01], [392, 0.2], [466, 0.21]]) tone(f, at, 0.13, 'square', 0.018); },
    shutter: () => { for (let i = 0; i < 9; i++) tone(90 + (i % 3) * 25, i * 0.045, 0.05, 'sawtooth', 0.03); }
  };

  Snd.play = (name) => {
    if (!Snd.enabled || !SOUNDS[name]) return;
    const now = Date.now();
    if (now - (last[name] || 0) < 250) return;
    last[name] = now;
    if (!audio()) return;
    try { SOUNDS[name](); } catch (e) { /* مفيش صوت، مش مشكلة */ }
  };
  Snd.unlock = () => { if (Snd.enabled) audio(); };

  CS.Sound = Snd;
})(window);
