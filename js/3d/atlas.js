/* الصور اللي بتترسم بالكود: يفط عربي، بوسترات، شاشات الألعاب، والخامات المتكررة. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const SIZE = 2048;
  const SIGN_FONT = '"Lalezar", "Cairo", "Noto Kufi Arabic", "DejaVu Sans", sans-serif';
  const TEXT_FONT = '"Cairo", "Noto Sans Arabic", "DejaVu Sans", sans-serif';

  const canvas = (w, h) => {
    const c = root.document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };

  /* نص بيصغّر نفسه لحد ما يدخل في العرض */
  function text(ctx, str, x, y, maxW, size, color, opts) {
    const o = opts || {};
    const font = o.font === 'sign' ? SIGN_FONT : TEXT_FONT;
    const weight = o.font === 'sign' ? 400 : o.weight || 700;
    let s = size;
    ctx.direction = 'rtl';
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      ctx.font = weight + ' ' + Math.round(s) + 'px ' + font;
      if (ctx.measureText(str).width <= maxW) break;
      s *= 0.9;
    }
    if (o.shadow) {
      ctx.fillStyle = o.shadow;
      ctx.fillText(str, x + s * 0.04, y + s * 0.06);
    }
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  const rect = (ctx, x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  const circle = (ctx, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  const poly = (ctx, pts, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fill();
  };
  const grad = (ctx, x0, y0, x1, y1, stops) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  };
  const rnd = (seed) => { let n = 0; return () => G.noise(seed, n++); };

  /* ---------- رسومات الألعاب (خيالية) ---------- */
  const ART = {
    harb(c, w, h) {
      rect(c, 0, 0, w, h, grad(c, 0, 0, 0, h, ['#2b1208', '#a2430f', '#f09a2a']));
      const r = rnd(1);
      for (let x = 0; x < w; x += w / 9) { const bh = h * (0.25 + r() * 0.4); rect(c, x, h - bh, w / 11, bh, '#120a08'); }
      c.strokeStyle = '#e9f6ff'; c.lineWidth = h * 0.012;
      c.beginPath(); c.arc(w / 2, h * 0.45, h * 0.16, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(w / 2 - h * 0.24, h * 0.45); c.lineTo(w / 2 + h * 0.24, h * 0.45); c.moveTo(w / 2, h * 0.21); c.lineTo(w / 2, h * 0.69); c.stroke();
      circle(c, w / 2, h * 0.45, h * 0.018, '#ff4040');
    },
    asateer(c, w, h) {
      rect(c, 0, 0, w, h, grad(c, 0, 0, w, h, ['#1c0b3a', '#5b2aa8', '#c25bd0']));
      c.save(); c.translate(w / 2, h * 0.48); c.rotate(-0.7);
      poly(c, [[-h * 0.03, -h * 0.42], [h * 0.03, -h * 0.42], [h * 0.045, h * 0.12], [-h * 0.045, h * 0.12]], '#e8eefc');
      rect(c, -h * 0.14, h * 0.12, h * 0.28, h * 0.05, '#ffcf4a');
      rect(c, -h * 0.025, h * 0.17, h * 0.05, h * 0.14, '#7a4a1c');
      c.restore();
      circle(c, w * 0.74, h * 0.55, h * 0.17, '#2e6fd8'); circle(c, w * 0.74, h * 0.55, h * 0.09, '#ffd45a');
    },
    maka3b(c, w, h) {
      rect(c, 0, 0, w, h, '#7ec8ff');
      const s = h / 9;
      rect(c, w * 0.72, h * 0.1, s * 1.4, s * 1.4, '#ffe46b');
      const r = rnd(3);
      for (let i = 0; i * s < w; i++) {
        const top = 4 + Math.round(Math.sin(i * 0.8) + r() * 1.4);
        for (let j = top; j * s < h; j++) rect(c, i * s, j * s, s - 1, s - 1, j === top ? '#4caf4f' : j < top + 3 ? '#8a5a33' : '#7d7f84');
      }
      for (const [x, y] of [[1, 3], [2, 3], [2, 2], [6, 2], [7, 2]]) rect(c, x * s, y * s, s - 1, s - 1, '#2f8a43');
    },
    mamalek(c, w, h) {
      rect(c, 0, 0, w, h, grad(c, 0, 0, 0, h, ['#f7c76b', '#f29f55', '#c9743c']));
      circle(c, w * 0.76, h * 0.26, h * 0.13, '#fff1c2');
      poly(c, [[w * 0.05, h * 0.72], [w * 0.32, h * 0.28], [w * 0.59, h * 0.72]], '#a9672f');
      poly(c, [[w * 0.32, h * 0.28], [w * 0.59, h * 0.72], [w * 0.42, h * 0.72]], '#86501f');
      poly(c, [[w * 0.42, h * 0.74], [w * 0.62, h * 0.42], [w * 0.82, h * 0.74]], '#b97a3a');
      rect(c, 0, h * 0.72, w, h * 0.12, '#2f87a8'); rect(c, 0, h * 0.84, w, h * 0.16, '#3f7a2e');
    },
    kora(c, w, h) {
      for (let i = 0; i < 8; i++) rect(c, (i * w) / 8, 0, w / 8 + 1, h, i % 2 ? '#2e8b3d' : '#35a047');
      c.strokeStyle = '#eef7ee'; c.lineWidth = Math.max(2, h * 0.014);
      c.strokeRect(w * 0.04, h * 0.07, w * 0.92, h * 0.86);
      c.beginPath(); c.moveTo(w / 2, h * 0.07); c.lineTo(w / 2, h * 0.93); c.moveTo(w / 2 + h * 0.2, h / 2); c.arc(w / 2, h / 2, h * 0.2, 0, Math.PI * 2); c.stroke();
      circle(c, w * 0.56, h * 0.56, h * 0.11, '#ffffff');
      circle(c, w * 0.56, h * 0.56, h * 0.038, '#1d1d1d');
      for (let k = 0; k < 5; k++) circle(c, w * 0.56 + Math.cos(k * 1.256) * h * 0.082, h * 0.56 + Math.sin(k * 1.256) * h * 0.082, h * 0.018, '#1d1d1d');
    },
    qabda(c, w, h) {
      rect(c, 0, 0, w, h, grad(c, 0, 0, 0, h, ['#230409', '#6d0f1c', '#1a0306']));
      const fighter = (x, dir, col) => {
        circle(c, x, h * 0.36, h * 0.08, col);
        rect(c, x - h * 0.08, h * 0.45, h * 0.16, h * 0.28, col);
        rect(c, x + dir * h * 0.05, h * 0.47, dir * h * 0.2, h * 0.055, col);
        rect(c, x - h * 0.09, h * 0.72, h * 0.06, h * 0.2, col); rect(c, x + h * 0.03, h * 0.72, h * 0.06, h * 0.2, col);
      };
      fighter(w * 0.32, 1, '#2f9bff'); fighter(w * 0.68, -1, '#ffb02e');
      rect(c, w * 0.05, h * 0.07, w * 0.38, h * 0.06, '#33d15a'); rect(c, w * 0.57, h * 0.07, w * 0.24, h * 0.06, '#33d15a'); rect(c, w * 0.81, h * 0.07, w * 0.14, h * 0.06, '#5c1a1a');
      circle(c, w / 2, h * 0.52, h * 0.05, '#fff3a0');
    },
    jazira(c, w, h) {
      rect(c, 0, 0, w, h * 0.62, grad(c, 0, 0, 0, h, ['#4aa7ef', '#bfe7ff']));
      rect(c, 0, h * 0.62, w, h * 0.38, '#1f6fa6');
      c.fillStyle = '#e8cf8e'; c.beginPath(); c.ellipse(w * 0.5, h * 0.74, w * 0.28, h * 0.11, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#3f9a46'; c.beginPath(); c.ellipse(w * 0.5, h * 0.69, w * 0.19, h * 0.08, 0, 0, Math.PI * 2); c.fill();
      circle(c, w * 0.43, h * 0.64, h * 0.07, '#2f8a3c'); circle(c, w * 0.56, h * 0.62, h * 0.09, '#2b7d37');
      c.fillStyle = '#ff5a3c'; c.beginPath(); c.arc(w * 0.72, h * 0.22, h * 0.13, Math.PI, 0); c.fill();
      c.strokeStyle = '#273244'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.72 - h * 0.13, h * 0.22); c.lineTo(w * 0.72, h * 0.4); c.lineTo(w * 0.72 + h * 0.13, h * 0.22); c.stroke();
      circle(c, w * 0.72, h * 0.41, h * 0.025, '#273244');
    },
    sibaq(c, w, h) {
      rect(c, 0, 0, w, h * 0.45, grad(c, 0, 0, 0, h * 0.45, ['#0d1a3f', '#e0627a']));
      rect(c, 0, h * 0.45, w, h * 0.55, '#27506a');
      poly(c, [[w * 0.45, h * 0.45], [w * 0.55, h * 0.45], [w * 0.95, h], [w * 0.05, h]], '#33373f');
      for (let i = 0; i < 4; i++) { const y = h * (0.5 + i * i * 0.04); rect(c, w / 2 - 2 - i, y, 4 + i * 2, h * (0.025 + i * 0.012), '#f5f5f5'); }
      rect(c, w * 0.36, h * 0.72, w * 0.28, h * 0.12, '#d7263d'); poly(c, [[w * 0.41, h * 0.72], [w * 0.44, h * 0.62], [w * 0.56, h * 0.62], [w * 0.59, h * 0.72]], '#b01c30');
      rect(c, w * 0.37, h * 0.83, w * 0.07, h * 0.07, '#101216'); rect(c, w * 0.56, h * 0.83, w * 0.07, h * 0.07, '#101216');
      circle(c, w * 0.39, h * 0.77, h * 0.02, '#ffe27a'); circle(c, w * 0.61, h * 0.77, h * 0.02, '#ffe27a');
    },
    madina(c, w, h) {
      rect(c, 0, 0, w, h, grad(c, 0, 0, 0, h, ['#12041f', '#3a0c4d', '#ff4d8d']));
      const r = rnd(9);
      for (let x = 0; x < w; x += w / 8) {
        const bh = h * (0.3 + r() * 0.45);
        rect(c, x, h - bh, w / 9, bh, '#140a22');
        for (let y = h - bh + 6; y < h - 6; y += h * 0.07) for (let k = 0; k < 3; k++) if (r() > 0.55) rect(c, x + 5 + (k * w) / 30, y, w / 60, h * 0.025, r() > 0.5 ? '#ffd86b' : '#58e1ff');
      }
      circle(c, w * 0.22, h * 0.22, h * 0.1, '#ffd0e0');
    },
    zilal(c, w, h) {
      rect(c, 0, 0, w, h, grad(c, 0, 0, 0, h, ['#04151a', '#0d4a52', '#062226']));
      circle(c, w * 0.68, h * 0.28, h * 0.2, '#d7fff0');
      const x = w * 0.46, y = h * 0.5, k = h;
      poly(c, [[x, y], [x - k * 0.46, y - k * 0.3], [x - k * 0.34, y - k * 0.06], [x - k * 0.44, y + k * 0.06], [x - k * 0.2, y + k * 0.05], [x - k * 0.06, y + k * 0.24], [x + k * 0.05, y + k * 0.07], [x + k * 0.22, y + k * 0.06], [x + k * 0.44, y - k * 0.28], [x + k * 0.16, y - k * 0.08], [x + k * 0.06, y - k * 0.22]], '#020607');
      circle(c, x + k * 0.035, y - k * 0.14, k * 0.016, '#ff5a3a');
      for (let i = 0; i < 5; i++) poly(c, [[w * (0.08 + i * 0.2), h], [w * (0.14 + i * 0.2), h * (0.72 + (i % 2) * 0.08)], [w * (0.2 + i * 0.2), h]], '#010404');
    }
  };

  function screen(c, w, h, id) {
    ART[id](c, w, h);
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, h * 0.84, w, h * 0.16);
    rect(c, w * 0.03, h * 0.89, w * 0.26, h * 0.05, '#35d46a');
    text(c, CS.DATA.gameById[id].name, w * 0.97, h * 0.92, w * 0.62, h * 0.12, '#ffffff', { align: 'right' });
  }

  function poster(c, w, h, id) {
    rect(c, 0, 0, w, h, '#101522');
    c.save(); c.translate(8, 8);
    c.beginPath(); c.rect(0, 0, w - 16, h - 92); c.clip();
    c.translate((w - 16 - (h - 92) * 1.2) / 2, 0);
    ART[id](c, (h - 92) * 1.2, h - 92);
    c.restore();
    text(c, CS.DATA.gameById[id].name, w / 2, h - 56, w - 24, 44, '#ffd23f', { font: 'sign' });
    text(c, 'العب عندنا', w / 2, h - 20, w - 30, 22, '#ffffff');
  }

  function board(c, w, h, bg, border, lines) {
    rect(c, 0, 0, w, h, bg);
    c.strokeStyle = border; c.lineWidth = Math.max(4, h * 0.045);
    c.strokeRect(c.lineWidth, c.lineWidth, w - c.lineWidth * 2, h - c.lineWidth * 2);
    for (const l of lines) text(c, l[0], l[4] != null ? l[4] : w / 2, l[1], l[5] || w * 0.9, l[2], l[3], { font: l[6] || 'sign', shadow: l[7] });
  }

  /* أدوات الرسم لباقي الملفات (خامات الأجهزة وغيرها) */
  G.draw = { text, rect, circle, poly, grad, rnd, canvas, TEXT_FONT, SIGN_FONT };

  /* ---------- الأطلس ---------- */
  G.makeAtlas = () => {
    const cv = canvas(SIZE, SIZE);
    const ctx = cv.getContext('2d');
    const entries = new Map();
    const A = { canvas: cv, version: 1, data: { shop: 'سايبر النجوم', prices: [], credit: 'none', owner: 'المعلّم' } };
    let x = 0, y = 0, row = 0;

    function paint(e) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, e.x, e.y);
      ctx.beginPath();
      ctx.rect(0, 0, e.w, e.h);
      ctx.clip();
      ctx.clearRect(0, 0, e.w, e.h);
      e.draw(ctx, e.w, e.h, A.data);
      ctx.restore();
    }
    A.add = (key, w, h, draw) => {
      if (x + w > SIZE) { x = 0; y += row + 6; row = 0; }
      if (y + h > SIZE) throw new Error('الأطلس اتملى: ' + key);
      const e = { x, y, w, h, draw };
      entries.set(key, e);
      x += w + 6;
      row = Math.max(row, h);
      paint(e);
      return e;
    };
    const entry = (key) => {
      const e = entries.get(key);
      if (!e) throw new Error('صورة مش موجودة: ' + key);
      return e;
    };
    /* [u0, v0, u1, v1] للمجسمات الثابتة */
    A.uv = (key) => { const e = entry(key); return [(e.x + 0.5) / SIZE, (e.y + 0.5) / SIZE, (e.x + e.w - 0.5) / SIZE, (e.y + e.h - 0.5) / SIZE]; };
    /* [x, y, عرض، ارتفاع] للمجسمات المتحركة */
    A.rect = (key) => { const u = A.uv(key); return [u[0], u[1], u[2] - u[0], u[3] - u[1]]; };
    A.aspect = (key) => { const e = entry(key); return e.w / e.h; };
    A.redraw = (key) => { paint(entry(key)); A.version++; };
    A.redrawAll = () => { for (const e of entries.values()) paint(e); A.version++; };

    /* يفط المحلات */
    const sign = (key, w, h, bg, border, title, titleColor, sub, subColor) =>
      A.add(key, w, h, (c, W, H) => board(c, W, H, bg, border, sub
        ? [[title, H * 0.4, H * 0.5, titleColor, null, null, 'sign', 'rgba(0,0,0,.35)'], [sub, H * 0.78, H * 0.2, subColor || '#fff', null, null, 'text']]
        : [[title, H * 0.52, H * 0.6, titleColor, null, null, 'sign', 'rgba(0,0,0,.35)']]));

    /* بالترتيب من الأطول للأقصر عشان مفيش مساحة تضيع */
    for (const g of CS.DATA.games) A.add('poster_' + g.id, 232, 330, (c, w, h) => poster(c, w, h, g.id));
    A.add('prices', 400, 330, (c, w, h, d) => {
      board(c, w, h, '#101a33', '#ffd23f', [['أسعار الساعة', 46, 52, '#ffd23f']]);
      d.prices.forEach((p, i) => {
        const yy = 108 + i * 43;
        text(c, p[0], w - 34, yy, w * 0.56, 30, '#ffffff', { align: 'right' });
        text(c, p[1], 96, yy, 130, 32, '#8ff0b2', { align: 'center' });
        rect(c, 30, yy + 21, w - 60, 2, 'rgba(255,255,255,.14)');
      });
    });
    A.add('photo', 220, 170, (c, w, h) => {
      rect(c, 0, 0, w, h, '#7a5230'); rect(c, 10, 10, w - 20, h - 20, '#e9dcc4');
      const face = (x, y, r, skin, hair) => { circle(c, x, y - r * 0.2, r * 1.05, hair); circle(c, x, y, r * 0.82, skin); circle(c, x - r * 0.28, y - r * 0.08, r * 0.09, '#222'); circle(c, x + r * 0.28, y - r * 0.08, r * 0.09, '#222'); rect(c, x - r * 1.1, y + r, r * 2.2, r * 1.6, hair === '#2e6b62' ? '#2e6b62' : '#39507a'); };
      face(w * 0.33, h * 0.46, 30, '#c98f66', '#2a1c12'); face(w * 0.67, h * 0.46, 30, '#d9a57c', '#2e6b62'); face(w * 0.5, h * 0.62, 20, '#d19b72', '#33241a');
    });
    A.add('carpet', 256, 170, (c, w, h) => {
      rect(c, 0, 0, w, h, '#8c1f2b'); rect(c, 10, 10, w - 20, h - 20, '#d8b25a'); rect(c, 18, 18, w - 36, h - 36, '#7a1824');
      for (let i = 0; i < 5; i++) { const cx = 44 + i * 42; poly(c, [[cx, h / 2 - 34], [cx + 18, h / 2], [cx, h / 2 + 34], [cx - 18, h / 2]], i % 2 ? '#d8b25a' : '#1f5f66'); }
      for (let i = 0; i < 12; i++) { rect(c, 26 + i * 18, 26, 8, 8, '#e7d6ac'); rect(c, 26 + i * 18, h - 34, 8, 8, '#e7d6ac'); }
    });
    A.add('menu_koshary', 220, 170, (c, w, h) => board(c, w, h, '#fff6da', '#c0392b', [['كشري', 42, 46, '#c0392b'], ['الطبق 55 ج', 94, 36, '#33210f'], ['صلصة وشطة زيادة ببلاش', 138, 22, '#33210f', null, null, 'text']]));
    A.add('menu_fool', 220, 170, (c, w, h) => board(c, w, h, '#f4efe2', '#1f7a4d', [['فول وطعمية', 44, 38, '#1f7a4d'], ['الساندوتشين 25 ج', 96, 30, '#33210f'], ['عيش سخن من الفرن', 138, 22, '#33210f', null, null, 'text']]));
    A.add('menu_grill', 220, 170, (c, w, h) => board(c, w, h, '#2b0f0b', '#ffb13b', [['مشويات', 42, 44, '#ffb13b'], ['ربع فرخة ورز 190 ج', 96, 28, '#fff'], ['على الفحم', 138, 24, '#ffdca8', null, null, 'text']]));
    A.add('menu_ahwa', 220, 170, (c, w, h) => board(c, w, h, '#12352a', '#e8d08a', [['المشاريب', 38, 40, '#e8d08a'], ['شاي 10 ج', 86, 30, '#fff'], ['قعدة مع الشلة 70 ج', 132, 24, '#fff', null, null, 'text']]));
    A.add('sign_shop', 1024, 190, (c, w, h, d) => {
      board(c, w, h, '#1747a6', '#ffd23f', [[d.shop, h * 0.43, h * 0.58, '#ffd23f', null, null, 'sign', 'rgba(0,0,0,.35)'], ['ألعاب · صيانة · تجميع كمبيوتر', h * 0.8, h * 0.19, '#ffffff', null, null, 'text']]);
    });
    sign('sign_parts', 800, 160, '#0e6e5c', '#f4f1de', 'الأمانة للكمبيوتر', '#ffffff', 'قطع غيار · أجهزة · إكسسوارات', '#d8fff3');
    sign('sign_clinic', 640, 160, '#f7fbf9', '#16845b', 'عيادة الدكتورة سامية', '#0f6a49', 'باطنة وأطفال · من 10 ص لـ 10 م', '#31574a');
    sign('sign_koshary', 640, 150, '#b3261e', '#ffe08a', 'كشري الحبايب', '#ffffff', 'من 1998 وإحنا على قديمه', '#ffe08a');
    sign('sign_grill', 640, 150, '#3a110c', '#ff9f2e', 'حاتي المعلّم رجب', '#ffb13b', 'كباب وكفتة وفراخ', '#ffe3c2');
    sign('sign_ahwa', 640, 150, '#14503c', '#e8d08a', 'قهوة الأحباب', '#fdf0c4', null);
    sign('sign_mosque', 512, 130, '#f3efe2', '#1c7a4a', 'مسجد الرحمة', '#14603a', null);
    sign('sign_fool', 512, 120, '#1f7a4d', '#fff1b8', 'فول عم صبحي', '#ffffff', null);
    sign('sign_kiosk', 384, 110, '#d9342b', '#ffffff', 'كشك أبو علي', '#ffffff', null);
    sign('sign_pharmacy', 512, 120, '#ffffff', '#1a8f5a', 'صيدلية الشفا', '#127a4b', null);
    sign('sign_home', 256, 96, '#12315f', '#ffffff', 'عمارة 7', '#ffffff', null);
    sign('sign_street', 384, 96, '#1d4e9e', '#ffffff', 'شارع الجمهورية', '#ffffff', null);
    sign('sign_closed_shop', 384, 96, '#6a6258', '#d9d2c4', 'للإيجار', '#f4efe4', null);
    sign('sign_bakery', 512, 120, '#8a4b17', '#ffe2ab', 'مخبز البركة', '#ffe9c0', null);
    sign('sign_barber', 512, 120, '#22304d', '#9fd0ff', 'صالون الأناقة', '#ffffff', null);
    A.add('ad_wall', 512, 240, (c, w, h) => {
      rect(c, 0, 0, w, h, '#e9e0c8'); rect(c, 14, 14, w - 28, h - 28, '#f6c944');
      text(c, 'اشحن رصيدك من هنا', w / 2, 74, w - 70, 60, '#7a1d16', { font: 'sign' });
      text(c, 'كروت ألعاب وشحن فوري', w / 2, 144, w - 70, 40, '#173a72', { font: 'sign' });
      text(c, 'ت: 0100 000 0000', w / 2, 196, w - 70, 26, '#33210f');
    });
    A.add('credit', 360, 150, (c, w, h, d) => {
      const m = d.credit === 'none' ? ['الشكك ممنوع', 'والزعل مرفوع'] : d.credit === 'all' ? ['اللي ممعهوش', 'يدفع بعدين'] : ['الشكك للحبايب', 'بس يا حبايب'];
      board(c, w, h, '#fffdf2', '#b3261e', [[m[0], h * 0.34, 50, '#b3261e'], [m[1], h * 0.7, 46, '#173a72']]);
    });
    A.add('nosmoke', 300, 100, (c, w, h) => board(c, w, h, '#ffffff', '#c0392b', [['ممنوع التدخين', h * 0.52, 44, '#c0392b']]));
    A.add('open_sign', 220, 90, (c, w, h) => board(c, w, h, '#127a4b', '#ffffff', [['مفتوح', h * 0.52, 54, '#ffffff']]));
    A.add('closed_sign', 220, 90, (c, w, h) => board(c, w, h, '#a8202f', '#ffffff', [['مقفول', h * 0.52, 54, '#ffffff']]));
    A.add('meter', 150, 170, (c, w, h) => {
      rect(c, 0, 0, w, h, '#cfd6da'); rect(c, 14, 16, w - 28, 52, '#13201a'); text(c, '04827.6', w / 2, 43, w - 40, 30, '#7dff9a', { weight: 700 });
      circle(c, w / 2, 112, 34, '#f6f8f9'); c.strokeStyle = '#4a555c'; c.lineWidth = 4; c.beginPath(); c.arc(w / 2, 112, 34, 0, Math.PI * 2); c.stroke(); rect(c, w / 2 - 2, 86, 4, 28, '#c0392b'); rect(c, 18, 152, w - 36, 8, '#6a757c');
    });
    for (const g of CS.DATA.games) A.add('screen_' + g.id, 224, 140, (c, w, h) => screen(c, w, h, g.id));
    A.add('screen_idle', 224, 140, (c, w, h) => {
      rect(c, 0, 0, w, h, grad(c, 0, 0, w, h, ['#2a6fd1', '#123c86']));
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) rect(c, w - 30 - j * 32, 12 + i * 28, 20, 18, ['#ffd23f', '#ff6b57', '#5ee08a', '#9ad0ff', '#c98bff', '#ffffff', '#ffb02e', '#51d1e0'][i * 2 + j]);
      rect(c, 0, h - 18, w, 18, 'rgba(10,18,40,.85)'); circle(c, w - 12, h - 9, 6, '#ffd23f');
      text(c, 'نظام المعلّم', w * 0.38, h * 0.45, w * 0.6, 30, 'rgba(255,255,255,.85)', { font: 'sign' });
    });
    A.add('screen_off', 64, 64, (c, w, h) => { rect(c, 0, 0, w, h, '#0b0e13'); poly(c, [[0, 0], [w * 0.6, 0], [0, h * 0.8]], '#141a22'); });
    A.add('screen_broken', 224, 140, (c, w, h) => {
      rect(c, 0, 0, w, h, '#1257a8');
      text(c, ':(', w * 0.2, h * 0.34, w * 0.4, 52, '#ffffff');
      text(c, 'حصلت مشكلة في الجهاز', w / 2, h * 0.68, w * 0.88, 20, '#ffffff');
      text(c, 'محتاج صيانة', w / 2, h * 0.86, w * 0.8, 18, '#cfe3ff');
    });
    A.add('screen_console', 224, 140, (c, w, h) => {
      rect(c, 0, 0, w, h, grad(c, 0, 0, 0, h, ['#161c3c', '#33246b']));
      for (let i = 0; i < 4; i++) rect(c, 18 + i * 50, 44, 42, 52, ['#2f9bff', '#ff5d73', '#35c46f', '#ffb02e'][i]);
      text(c, 'اختار لعبة', w / 2, 118, w * 0.8, 22, '#ffffff'); rect(c, 18, 40, 42, 4, '#ffffff');
    });
    A.add('screen_match', 224, 140, (c, w, h) => {
      ART.kora(c, w, h);
      const r = rnd(21);
      for (let i = 0; i < 10; i++) circle(c, w * (0.1 + r() * 0.8), h * (0.15 + r() * 0.7), 4, i % 2 ? '#e02f3a' : '#ffffff');
      rect(c, w * 0.18, 4, w * 0.64, 22, 'rgba(0,0,0,.7)'); text(c, 'الأحمر 2 - 1 الأبيض', w / 2, 15, w * 0.6, 15, '#fff');
    });
    A.add('grill_coals', 128, 64, (c, w, h) => { rect(c, 0, 0, w, h, '#1c1410'); const r = rnd(44); for (let i = 0; i < 90; i++) circle(c, r() * w, r() * h, 2 + r() * 5, r() > 0.5 ? '#ff6a1c' : r() > 0.5 ? '#ffb13b' : '#5a2414'); });
    return A;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
