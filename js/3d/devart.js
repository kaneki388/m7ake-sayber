/* خامات الأجهزة: خلفيات الشاشات وواجهات الكيسات (مراوح RGB) وزجاج الكيسة من جوه.
   كل حاجة بتترسم بالكود، ولو ملف assets/devart.js (الصور بتاعتك بعد تصحيح المنظور) موجود
   بيتحط فوقها: الخلفيات الحقيقية وصور جوه الكيسات. من غيره اللعبة بتكمّل عادي. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const TAU = Math.PI * 2;
  const W = 2048, H = 1536, GAP = 6, PAD = 2;

  const DevArt = { ready: false, version: 0, canvas: null, photos: 0, walls: [], photoWalls: [], procWalls: [] };
  const tiles = new Map();
  const glows = new Map();
  let ctx = null, D = null;
  let px = 0, py = 0, rowH = 0;

  const hash = (id) => { let h = 2166136261; const s = String(id); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const hsl = (h, s, l, a) => 'hsla(' + Math.round(h) + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')';
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';

  /* ---------- الأطلس: رفوف بسيطة ---------- */
  function add(key, w, h, draw, extra) {
    if (px + w + PAD * 2 > W) { px = 0; py += rowH + GAP; rowH = 0; }
    const e = Object.assign({ key, x: px + PAD, y: py + PAD, w, h, draw }, extra);
    px += w + PAD * 2 + GAP;
    rowH = Math.max(rowH, h + PAD * 2);
    if (py + rowH > H) throw new Error('أطلس خامات الأجهزة اتملى');
    tiles.set(key, e);
    return e;
  }
  function paint(e) {
    if (!ctx || !e.draw) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, e.x, e.y);
    ctx.beginPath();
    ctx.rect(0, 0, e.w, e.h);
    ctx.clip();
    ctx.clearRect(0, 0, e.w, e.h);
    e.draw(ctx, e.w, e.h);
    ctx.restore();
    /* حواف مكررة عشان الميب ماب ميسحبش لون الجار */
    const cv = DevArt.canvas, x = e.x, y = e.y, w = e.w, h = e.h;
    ctx.drawImage(cv, x, y, w, 1, x, y - PAD, w, PAD);
    ctx.drawImage(cv, x, y + h - 1, w, 1, x, y + h, w, PAD);
    ctx.drawImage(cv, x, y, 1, h, x - PAD, y, PAD, h);
    ctx.drawImage(cv, x + w - 1, y, 1, h, x + w, y, PAD, h);
  }
  /* [u, v, عرض، ارتفاع] جوه الأطلس */
  DevArt.rect = (key) => {
    const e = tiles.get(key);
    if (!e) throw new Error('خامة جهاز مش موجودة: ' + key);
    return [(e.x + 1) / W, (e.y + 1) / H, (e.w - 2) / W, (e.h - 2) / H];
  };
  DevArt.glow = (key) => glows.get(key) || null;

  /* ---------- شكل نظام المعلّم فوق الخلفية: أيقونات وشريط مهام ---------- */
  function chrome(c, w, h) {
    const s = w / 224;
    const cols = ['#ffd23f', '#ff6b57', '#5ee08a', '#9ad0ff', '#c98bff', '#ffffff', '#ffb02e', '#51d1e0'];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 2; j++) {
        c.fillStyle = cols[i * 2 + j];
        c.globalAlpha = 0.9;
        c.fillRect(w - (30 + j * 32) * s, (12 + i * 28) * s, 20 * s, 18 * s);
        c.globalAlpha = 1;
      }
    }
    c.fillStyle = 'rgba(10,18,40,.85)';
    c.fillRect(0, h - 18 * s, w, 18 * s);
    D.circle(c, w - 12 * s, h - 9 * s, 6 * s, '#ffd23f');
    D.text(c, 'نظام المعلّم', 66 * s, h - 9 * s, 110 * s, 10 * s, 'rgba(255,255,255,.7)');
  }

  /* ---------- خلفيات مرسومة ---------- */
  function wTunnel(c, w, h) {
    const r = D.rnd(11), cx = w / 2, cy = h * 0.5;
    D.rect(c, 0, 0, w, h, '#080102');
    c.globalCompositeOperation = 'lighter';
    let g = c.createRadialGradient(cx, cy, 0, cx, cy, h * 0.7);
    g.addColorStop(0, 'rgba(255,50,50,.6)'); g.addColorStop(0.3, 'rgba(160,0,24,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.lineCap = 'round';
    for (let i = 0; i < 54; i++) {
      const a = r() * TAU, r0 = h * (0.1 + r() * 0.14), r1 = h * (0.32 + r() * 0.7);
      const x0 = cx + Math.cos(a) * r0 * 1.6, y0 = cy + Math.sin(a) * r0, x1 = cx + Math.cos(a) * r1 * 1.6, y1 = cy + Math.sin(a) * r1;
      g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(255,70,70,.95)'); g.addColorStop(1, 'rgba(255,20,40,0)');
      c.strokeStyle = g; c.lineWidth = 1 + r() * 3.2;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    }
    c.strokeStyle = 'rgba(255,60,60,.55)'; c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5; const x = cx + Math.cos(a) * h * 0.2 * 1.6, y = cy + Math.sin(a) * h * 0.2; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
    c.closePath(); c.stroke();
    c.globalCompositeOperation = 'source-over';
  }
  function wWaves(c, w, h) {
    let g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#04020a'); g.addColorStop(1, '#160a2c');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 10; k++) {
      const ph = k * 0.5, amp = h * (0.1 + 0.04 * Math.sin(k * 1.7)), y0 = h * (0.42 + 0.035 * k);
      g = c.createLinearGradient(0, 0, w, 0);
      const h0 = 250 + k * 14;
      g.addColorStop(0, hsl(h0, 90, 55, 0.8)); g.addColorStop(0.5, hsl(h0 + 90, 95, 58, 0.85)); g.addColorStop(1, hsl(h0 + 190, 95, 60, 0.8));
      for (const [lw, al] of [[6 + (k % 3) * 2, 0.12], [2.6, 0.35], [1.2, 0.95]]) {
        c.strokeStyle = g; c.globalAlpha = al; c.lineWidth = lw;
        c.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const y = y0 + Math.sin(x * 0.017 + ph) * amp + Math.sin(x * 0.006 + ph * 2) * amp * 0.7;
          if (x) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.stroke();
      }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  function wNebula(c, w, h) {
    const r = D.rnd(23);
    D.rect(c, 0, 0, w, h, '#030316');
    c.globalCompositeOperation = 'lighter';
    const pal = [[130, 50, 255], [40, 110, 255], [255, 50, 210], [30, 210, 255]];
    for (let i = 0; i < 20; i++) {
      const p = pal[Math.floor(r() * pal.length)], x = w * (0.1 + r() * 0.8), y = h * (0.1 + r() * 0.8), rad = h * (0.25 + r() * 0.5);
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, rgba(p, 0.34)); g.addColorStop(1, rgba(p, 0));
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(210,225,255,' + (0.2 + r() * 0.7) + ')'; const s = r() < 0.12 ? 2 : 1; c.fillRect(r() * w, r() * h, s, s); }
    /* شعار مجرد في النص */
    c.strokeStyle = 'rgba(225,215,255,.85)'; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round';
    const cx = w / 2, cy = h * 0.5;
    c.beginPath(); c.moveTo(cx - h * 0.3, cy + h * 0.1); c.lineTo(cx - h * 0.04, cy - h * 0.16); c.lineTo(cx + h * 0.3, cy - h * 0.04); c.lineTo(cx + h * 0.06, cy + h * 0.1); c.stroke();
    c.globalCompositeOperation = 'source-over';
  }
  function wSunset(c, w, h) {
    const hz = h * 0.62;
    let g = c.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, '#26356f'); g.addColorStop(0.45, '#8a6fb0'); g.addColorStop(0.8, '#ff9a5a'); g.addColorStop(1, '#ffd69a');
    c.fillStyle = g; c.fillRect(0, 0, w, hz);
    g = c.createRadialGradient(w * 0.62, hz, 0, w * 0.62, hz, h * 0.5);
    g.addColorStop(0, 'rgba(255,230,170,.65)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, hz);
    const r = D.rnd(5);
    for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(255,170,150,' + (0.14 + r() * 0.16) + ')'; c.beginPath(); c.ellipse(w * (0.1 + i * 0.2 + r() * 0.1), hz * (0.45 + r() * 0.35), w * (0.1 + r() * 0.1), 4 + r() * 5, 0, 0, TAU); c.fill(); }
    D.poly(c, [[0, hz], [0, hz * 0.8], [w * 0.1, hz * 0.7], [w * 0.2, hz * 0.52], [w * 0.28, hz * 0.62], [w * 0.4, hz * 0.8], [w * 0.5, hz]], '#2a3568');
    D.poly(c, [[w * 0.55, hz], [w * 0.7, hz * 0.97], [w * 0.9, hz * 0.96], [w, hz * 0.97], [w, hz]], '#161d44');
    g = c.createLinearGradient(0, hz, 0, h);
    g.addColorStop(0, '#f1a47e'); g.addColorStop(0.35, '#a1699a'); g.addColorStop(1, '#2b3b80');
    c.fillStyle = g; c.fillRect(0, hz, w, h - hz);
    c.fillStyle = 'rgba(255,255,255,.1)';
    for (let i = 0; i < 26; i++) c.fillRect(r() * w, hz + 4 + r() * (h - hz), 12 + r() * 50, 1);
  }
  function wHex(c, w, h) {
    const r = D.rnd(41), cx = w / 2, cy = h / 2;
    let g = c.createRadialGradient(cx, cy, 0, cx, cy, h * 0.85);
    g.addColorStop(0, '#e02bd8'); g.addColorStop(0.45, '#8a1a9c'); g.addColorStop(1, '#1d0730');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,190,255,.1)'; c.lineWidth = 1;
    const hs = h * 0.09;
    for (let row = -1; row < h / (hs * 1.5) + 1; row++) for (let col = -1; col < w / (hs * 1.74) + 1; col++) {
      const x = col * hs * 1.74 + (row & 1 ? hs * 0.87 : 0), y = row * hs * 1.5;
      c.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + TAU / 12; const X = x + Math.cos(a) * hs, Y = y + Math.sin(a) * hs; if (k) c.lineTo(X, Y); else c.moveTo(X, Y); } c.closePath(); c.stroke();
    }
    c.strokeStyle = 'rgba(255,130,255,.4)'; c.lineWidth = 2;
    for (let i = 0; i < 12; i++) { let x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { if (k % 2) y += (r() - 0.5) * h * 0.5; else x += (r() - 0.5) * w * 0.4; c.lineTo(x, y); } c.stroke(); }
    c.globalCompositeOperation = 'lighter';
    for (const [lw, al] of [[18, 0.12], [10, 0.25], [5, 0.9]]) { c.strokeStyle = 'rgba(255,120,255,' + al + ')'; c.lineWidth = lw; c.beginPath(); c.arc(cx, cy, h * 0.27, 0.35, TAU - 0.35); c.stroke(); }
    c.globalCompositeOperation = 'source-over';
    D.circle(c, cx, cy, h * 0.17, 'rgba(255,245,255,.95)');
    D.poly(c, [[cx - h * 0.1, cy - h * 0.05], [cx, cy + h * 0.06], [cx + h * 0.1, cy - h * 0.05], [cx + h * 0.05, cy - h * 0.1], [cx, cy - h * 0.03], [cx - h * 0.05, cy - h * 0.1]], '#c026c4');
  }
  function wSynth(c, w, h) {
    const hz = h * 0.58, r = D.rnd(7);
    let g = c.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, '#16043a'); g.addColorStop(0.6, '#6a1b9a'); g.addColorStop(1, '#ff3d8a');
    c.fillStyle = g; c.fillRect(0, 0, w, hz);
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.2 + r() * 0.6) + ')'; c.fillRect(r() * w, r() * hz * 0.7, 1, 1); }
    g = c.createLinearGradient(0, hz - h * 0.3, 0, hz);
    g.addColorStop(0, '#ffe45e'); g.addColorStop(1, '#ff2f92');
    c.fillStyle = g; c.beginPath(); c.arc(w / 2, hz - h * 0.02, h * 0.24, Math.PI, TAU); c.fill();
    c.fillStyle = '#6a1b9a';
    for (let i = 0; i < 6; i++) c.fillRect(w / 2 - h * 0.26, hz - h * 0.02 - h * 0.2 + i * h * 0.034, h * 0.52, 1.2 + i * 0.7);
    D.poly(c, [[0, hz], [w * 0.1, hz * 0.8], [w * 0.2, hz * 0.9], [w * 0.3, hz * 0.7], [w * 0.4, hz]], '#2a0a50');
    D.poly(c, [[w * 0.6, hz], [w * 0.72, hz * 0.76], [w * 0.84, hz * 0.88], [w * 0.94, hz * 0.78], [w, hz * 0.9], [w, hz]], '#2a0a50');
    D.rect(c, 0, hz, w, h - hz, '#120428');
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = 'rgba(255,60,220,.8)'; c.lineWidth = 1.4;
    for (let i = 1; i <= 9; i++) { const t = i / 9, y = hz + (h - hz) * t * t; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    for (let i = -10; i <= 10; i++) { c.beginPath(); c.moveTo(w / 2 + i * 4, hz); c.lineTo(w / 2 + i * w * 0.11, h); c.stroke(); }
    c.globalCompositeOperation = 'source-over';
  }

  /* ---------- مراوح الكيسة (واجهة وزجاج) ---------- */
  const THEMES = {
    red: { ring: () => [255, 45, 45], glow: [1.0, 0.18, 0.15] },
    blue: { ring: () => [43, 140, 255], glow: [0.15, 0.5, 1.0] },
    rainbow: { ring: (t) => hue(t), glow: [0.7, 0.45, 1.0] },
    pink: { ring: (t) => mix([255, 61, 240], [61, 242, 255], Math.abs(Math.sin(t * Math.PI))), glow: [1.0, 0.25, 0.9] },
    purple: { ring: () => [166, 77, 255], glow: [0.6, 0.25, 1.0] },
    white: { ring: () => [232, 244, 255], glow: [0.75, 0.85, 1.0] },
    green: { ring: () => [53, 255, 122], glow: [0.2, 1.0, 0.45] }
  };
  function hue(t) {
    const h = ((t % 1) + 1) % 1 * 6, i = Math.floor(h), f = h - i, q = 1 - f;
    const v = [[1, f, 0], [q, 1, 0], [0, 1, f], [0, q, 1], [f, 0, 1], [1, 0, q]][i % 6];
    return v.map((x) => Math.round(70 + x * 185));
  }
  function fan(c, cx, cy, R, th) {
    c.fillStyle = '#12141a';
    c.beginPath(); c.arc(cx, cy, R * 1.12, 0, TAU); c.fill();
    const seg = 60;
    for (const [lw, al] of [[R * 0.3, 0.14], [R * 0.2, 0.3], [R * 0.1, 1]]) {
      c.lineWidth = lw; c.lineCap = 'butt';
      for (let i = 0; i < seg; i++) {
        c.strokeStyle = rgba(th.ring(i / seg), al);
        c.beginPath(); c.arc(cx, cy, R * 0.94, (i / seg) * TAU - 0.02, ((i + 1) / seg) * TAU + 0.02); c.stroke();
      }
    }
    c.fillStyle = 'rgba(18,20,26,.96)';
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU, r0 = R * 0.2, r1 = R * 0.84;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      c.quadraticCurveTo(cx + Math.cos(a + 0.4) * (r0 + r1) * 0.6, cy + Math.sin(a + 0.4) * (r0 + r1) * 0.6, cx + Math.cos(a + 0.8) * r1, cy + Math.sin(a + 0.8) * r1);
      c.quadraticCurveTo(cx + Math.cos(a + 0.62) * (r0 + r1) * 0.5, cy + Math.sin(a + 0.62) * (r0 + r1) * 0.5, cx + Math.cos(a + 0.5) * r0, cy + Math.sin(a + 0.5) * r0);
      c.closePath(); c.fill();
    }
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(cx, cy, R * 0.15, cx, cy, R * 0.95), m = th.ring(0.25);
    g.addColorStop(0, rgba(m, 0.34)); g.addColorStop(1, rgba(m, 0.06));
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R * 0.94, 0, TAU); c.fill();
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#0b0c10'; c.beginPath(); c.arc(cx, cy, R * 0.2, 0, TAU); c.fill();
    c.strokeStyle = rgba(th.ring(0.6), 0.7); c.lineWidth = Math.max(1, R * 0.03);
    c.beginPath(); c.arc(cx, cy, R * 0.13, 0, TAU); c.stroke();
  }
  function front(c, w, h, th) {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#171a21'); g.addColorStop(1, '#090a0e');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.05)';
    for (let y = 3, j = 0; y < h; y += 6, j++) for (let x = 3 + (j & 1) * 3; x < w; x += 6) { c.beginPath(); c.arc(x, y, 1.2, 0, TAU); c.fill(); }
    const R = w * 0.32;
    [0.17, 0.5, 0.83].forEach((f) => fan(c, w / 2, h * f, R, th));
    c.fillStyle = 'rgba(255,255,255,.06)';
    c.beginPath(); c.moveTo(w * 0.05, 0); c.lineTo(w * 0.45, 0); c.lineTo(w * 0.05, h * 0.55); c.closePath(); c.fill();
  }
  /* جوه الكيسة من الزجاج: ماذربورد ومروحة ورام وكارت شاشة وباور */
  function side(c, w, h, th) {
    const cl = th.ring(0.1), c2 = th.ring(0.6);
    D.rect(c, 0, 0, w, h, '#06070b');
    D.rect(c, w * 0.1, h * 0.05, w * 0.74, h * 0.7, '#0f121a');
    c.strokeStyle = 'rgba(255,255,255,.04)'; c.lineWidth = 1;
    for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(w * 0.1, h * (0.08 + i * 0.047)); c.lineTo(w * 0.84, h * (0.08 + i * 0.047)); c.stroke(); }
    D.rect(c, w * 0.12, h * 0.77, w * 0.7, h * 0.2, '#0b0c10');
    for (let i = 0; i < 26; i++) D.rect(c, w * (0.14 + i * 0.026), h * 0.9, w * 0.014, h * 0.025, '#05060a');
    /* مراوح الواجهة (يمين) */
    [0.2, 0.42, 0.64].forEach((f, i) => fan(c, w * 0.9, h * f, w * 0.082, th.ring.length ? { ring: (t) => th.ring((t + i * 0.2) % 1) } : th));
    /* مروحة الشفط ورا + مبرّد المعالج */
    fan(c, w * 0.19, h * 0.19, w * 0.085, th);
    D.rect(c, w * 0.34, h * 0.14, w * 0.17, h * 0.3, '#1b1f29');
    c.strokeStyle = 'rgba(160,170,190,.35)';
    for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(w * 0.34, h * (0.15 + i * 0.024)); c.lineTo(w * 0.51, h * (0.15 + i * 0.024)); c.stroke(); }
    fan(c, w * 0.425, h * 0.29, w * 0.066, th);
    /* رام */
    for (let i = 0; i < 2; i++) { D.rect(c, w * (0.57 + i * 0.045), h * 0.12, w * 0.028, h * 0.3, '#12151c'); c.globalCompositeOperation = 'lighter'; D.rect(c, w * (0.5775 + i * 0.045), h * 0.13, w * 0.009, h * 0.28, rgba(i ? c2 : cl, 0.95)); c.globalCompositeOperation = 'source-over'; }
    /* كارت الشاشة */
    D.rect(c, w * 0.16, h * 0.54, w * 0.64, h * 0.11, '#191c25');
    D.rect(c, w * 0.16, h * 0.64, w * 0.64, h * 0.012, '#0a0b0f');
    c.globalCompositeOperation = 'lighter';
    D.rect(c, w * 0.2, h * 0.585, w * 0.56, h * 0.012, rgba(cl, 0.9));
    D.rect(c, w * 0.2, h * 0.585 - 3, w * 0.56, 8, rgba(cl, 0.12));
    c.globalCompositeOperation = 'source-over';
    /* كابلات */
    c.strokeStyle = '#050609'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(w * 0.2, h * 0.76); c.bezierCurveTo(w * 0.12, h * 0.55, w * 0.3, h * 0.5, w * 0.34, h * 0.36); c.stroke();
    c.beginPath(); c.moveTo(w * 0.62, h * 0.76); c.bezierCurveTo(w * 0.7, h * 0.6, w * 0.6, h * 0.5, w * 0.66, h * 0.3); c.stroke();
    /* ضوء الألوان على كل حاجة */
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, col] of [[0.9, 0.42, cl], [0.19, 0.19, c2], [0.5, 0.6, cl]]) {
      const g = c.createRadialGradient(w * x, h * y, 0, w * x, h * y, w * 0.4);
      g.addColorStop(0, rgba(col, 0.2)); g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(255,255,255,.05)';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.5, 0); c.lineTo(0, h * 0.7); c.closePath(); c.fill();
  }

  /* ---------- بناء الأطلس ---------- */
  const PROC = [['w_tunnel', wTunnel, [1.1, 0.25, 0.25]], ['w_waves', wWaves, [0.7, 0.45, 1.1]], ['w_nebula', wNebula, [0.55, 0.4, 1.15]],
    ['w_sunset', wSunset, [1.1, 0.7, 0.55]], ['w_hex', wHex, [1.15, 0.3, 1.0]], ['w_synth', wSynth, [1.1, 0.35, 0.9]]];
  const PHOTO_WALLS = ['red', 'soldier', 'waves', 'rog', 'mk', 'desk', 'pink', 'ninja', 'win10', 'naruto'];
  const CHROMELESS = new Set(['desk', 'win10']);
  /* الألعاب اللي ليها صورة حقيقية: اللعبة ← الصورة */
  const PHOTO_GAMES = { qabda: 'mk', harb: 'soldier', zilal: 'ninja', asateer: 'naruto' };
  const SIDE_PHOTO = { red: 'red', blue: 'blue', white: 'white', magenta: 'magenta' };
  /* ثيم الواجهة ← جوه الكيسة */
  const SIDE_OF = { red: 'red', blue: 'blue', rainbow: 'rainbow', pink: 'magenta', purple: 'magenta', white: 'white', green: 'blue' };
  const SIDE_THEMES = { red: THEMES.red, blue: THEMES.blue, white: THEMES.white, magenta: THEMES.pink, rainbow: THEMES.rainbow };
  const SW = 384, SH = 216;

  function cover(c, img, w, h) {
    const k = Math.max(w / img.width, h / img.height), iw = w / k, ih = h / k;
    c.drawImage(img, (img.width - iw) / 2, (img.height - ih) / 2, iw, ih, 0, 0, w, h);
  }

  function build() {
    const doc = root.document;
    const cv = doc.createElement('canvas');
    cv.width = W; cv.height = H;
    DevArt.canvas = cv;
    ctx = cv.getContext('2d');
    D = G.draw;
    tiles.clear(); px = py = rowH = 0;
    for (const [key, fn, glow] of PROC) { add(key, SW, SH, (c, w, h) => { fn(c, w, h); chrome(c, w, h); }); glows.set(key, glow); }
    for (const k of PHOTO_WALLS) add('p_' + k, SW, SH, null);
    for (const g of Object.keys(PHOTO_GAMES)) add('g_' + g, SW, SH, null);
    for (const k of Object.keys(THEMES)) add('f_' + k, 150, 320, (c, w, h) => front(c, w, h, THEMES[k]));
    for (const k of Object.keys(SIDE_THEMES)) add('s_' + k, 256, 256, (c, w, h) => side(c, w, h, SIDE_THEMES[k]));
    for (const e of tiles.values()) paint(e);
    DevArt.procWalls = PROC.map((p) => p[0]);
    DevArt.walls = DevArt.procWalls.slice();
    DevArt.version++;
    DevArt.ready = true;
  }

  /* الصور الحقيقية (لو الملف الاختياري موجود) بتتحط فوق المرسوم */
  function loadPhotos(done) {
    const data = root.CS.DEV_ART;
    if (!data || !root.Image) { if (done) done(0); return; }
    const jobs = [];
    PHOTO_WALLS.forEach((k, idx) => { if (data.wp && data.wp[k]) jobs.push({ kind: 'wp', k, idx, src: data.wp[k].src, glow: data.wp[k].glow }); });
    Object.keys(SIDE_PHOTO).forEach((k, idx) => { if (data.side && data.side[k]) jobs.push({ kind: 'side', k, idx: 100 + idx, src: data.side[k] }); });
    let left = jobs.length;
    if (!left) { if (done) done(0); return; }
    const got = [];
    const finish = () => {
      /* ترتيب ثابت مهما كانت الصور وصلت بأي ترتيب، عشان كل جهاز يفضل بنفس الخلفية */
      got.sort((a, b) => a.idx - b.idx);
      for (const j of got) {
        if (j.kind === 'wp') {
          const wall = tiles.get('p_' + j.k);
          wall.draw = (c, w, h) => { cover(c, j.img, w, h); if (!CHROMELESS.has(j.k)) chrome(c, w, h); };
          paint(wall);
          glows.set('p_' + j.k, j.glow.map((v) => v * 1.1));
          DevArt.photoWalls.push('p_' + j.k);
          for (const [gid, pk] of Object.entries(PHOTO_GAMES)) {
            if (pk !== j.k) continue;
            const gt = tiles.get('g_' + gid);
            gt.draw = (c, w, h) => {
              cover(c, j.img, w, h);
              c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, h * 0.84, w, h * 0.16);
              D.rect(c, w * 0.03, h * 0.89, w * 0.26, h * 0.05, '#35d46a');
              D.text(c, CS.DATA.gameById[gid].name, w * 0.97, h * 0.92, w * 0.62, h * 0.12, '#ffffff', { align: 'right' });
            };
            paint(gt);
            glows.set('g_' + gid, j.glow.map((v) => v * 1.1));
          }
        } else {
          const st = tiles.get('s_' + j.k);
          st.draw = (c, w, h) => c.drawImage(j.img, 0, 0, w, h);
          paint(st);
        }
      }
      DevArt.photos = got.length;
      DevArt.walls = DevArt.photoWalls.concat(DevArt.photoWalls, DevArt.procWalls);
      DevArt.version++;
      if (done) done(got.length);
    };
    for (const j of jobs) {
      const img = new root.Image();
      img.onload = () => { j.img = img; got.push(j); if (!--left) finish(); };
      img.onerror = () => { if (!--left) finish(); };
      img.src = j.src;
    }
  }

  DevArt.init = (done) => {
    if (DevArt.ready || !root.document) { if (done) done(DevArt.ready); return; }
    try { build(); } catch (e) { DevArt.ready = false; if (root.console) root.console.warn('devart', e); if (done) done(false); return; }
    loadPhotos(() => { if (done) done(true); });
  };
  /* الخطوط جت متأخر: نرسم الحاجات اللي فيها نص تاني */
  DevArt.redraw = () => {
    if (!DevArt.ready) return;
    for (const e of tiles.values()) paint(e);
    DevArt.version++;
  };

  /* ---------- اختيارات ثابتة لكل جهاز ---------- */
  DevArt.wall = (id) => DevArt.walls[hash('w' + id) % DevArt.walls.length];
  DevArt.game = (gameId) => {
    const e = tiles.get('g_' + gameId);
    return e && e.draw ? 'g_' + gameId : null;
  };
  const POOL = { ultra: ['rainbow', 'white', 'pink', 'blue'], gaming: ['red', 'blue', 'pink', 'rainbow', 'purple', 'green', 'white'] };
  DevArt.caseStyle = (d, cat) => {
    const pool = POOL[cat] || POOL.gaming;
    const theme = pool[hash('c' + d.id) % pool.length];
    return { theme, front: 'f_' + theme, side: 's_' + SIDE_OF[theme], glow: THEMES[theme].glow, seed: hash('s' + d.id) };
  };

  CS.DevArt = DevArt;
})(typeof globalThis !== 'undefined' ? globalThis : window);
