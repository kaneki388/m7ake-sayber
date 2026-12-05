/* قطع ديكور بتتكرر: شبابيك وبلكونات وعمارات وعواميد نور وشجر وكراسي ويفط.
   كل "منطقة" بتجمّع المجسمات الثابتة وحدود التصادم وأماكن التفاعل واللمض. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const P = {};

  P.area = (atlas) => {
    const A = {
      atlas, b: G.builder(), colliders: [], interact: [], lights: [],
      /* حيطة لو أعلى من متر ونص (بتحجب النظر) */
      solid(x0, z0, x1, z1, h, extra) {
        A.colliders.push(Object.assign({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), h: h == null ? 1.1 : h, wall: h >= 1.8 }, extra));
      },
      use(kind, x0, y0, z0, x1, y1, z1, pick, extra) {
        A.interact.push(Object.assign({ kind, x0, y0, z0, x1, y1, z1, pick }, extra));
      },
      lamp(x, y, z, r, color, indoor, group) {
        A.lights.push({ x, y, z, r, color: G.rgb(color), indoor, group });
      }
    };
    return A;
  };

  const shade = (hex, k) => {
    const c = G.rgb(hex);
    return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
  };
  P.shade = shade;

  /* صندوق له تصادم */
  P.block = (A, x0, z0, x1, z1, y0, y1, color, opts) => {
    A.b.box(x0, y0, z0, x1, y1, z1, color, opts);
    A.solid(x0, z0, x1, z1, y1 - y0);
  };

  /* لوحة من الأطلس بإطار */
  P.board = (A, key, x, y, z, yaw, w, frame, opts) => {
    const h = w / A.atlas.aspect(key);
    const b = A.b;
    b.push(x, y, z, yaw);
    if (frame) b.box(-w / 2 - 0.05, -h / 2 - 0.05, -0.06, w / 2 + 0.05, h / 2 + 0.05, -0.012, frame, opts && opts.indoor ? { indoor: true } : null);
    b.sign(0, 0, 0, 0, w, h, A.atlas.uv(key), opts);
    b.pop();
    return h;
  };

  /* شباك على واجهة وشها ناحية face (+1 يعني +z) */
  P.window = (A, cx, y, z, w, h, face, seed) => {
    const b = A.b;
    const wood = ['#6b4a2f', '#e9e4d8', '#35684f', '#7d6a55'][Math.floor(G.noise(seed, 1) * 4)];
    const lit = G.noise(seed, 3) < 0.42;
    b.box(cx - w / 2 - 0.07, y - 0.07, z, cx + w / 2 + 0.07, y + h + 0.07, z + face * 0.035, wood);
    b.wallZ(z + face * 0.045, cx - w / 2, cx + w / 2, y, y + h, face, lit ? '#ffd78e' : '#3d5266', lit ? { emis: 2 } : null);
    b.box(cx - 0.025, y, z + face * 0.04, cx + 0.025, y + h, z + face * 0.065, wood);
    if (G.noise(seed, 4) < 0.28) {
      b.box(cx - w / 2 - 0.34, y, z, cx - w / 2 - 0.08, y + h, z + face * 0.06, wood);
      b.box(cx + w / 2 + 0.08, y, z, cx + w / 2 + 0.34, y + h, z + face * 0.06, wood);
    }
  };

  P.balcony = (A, cx, y, z, w, face, color) => {
    const b = A.b;
    const zo = z + face * 0.75;
    b.box(cx - w / 2, y - 0.14, z, cx + w / 2, y, zo, shade(color, 0.82));
    b.box(cx - w / 2, y + 0.86, zo - face * 0.06, cx + w / 2, y + 0.94, zo, '#3b3f45');
    for (let x = cx - w / 2 + 0.05; x < cx + w / 2; x += 0.28) b.box(x - 0.015, y, zo - face * 0.045, x + 0.015, y + 0.86, zo - face * 0.015, '#3b3f45');
    for (const s of [-1, 1]) b.box(cx + s * (w / 2 - 0.04), y + 0.86, z, cx + s * (w / 2), y + 0.94, zo, '#3b3f45');
  };

  P.acUnit = (A, x, y, z, face) => {
    A.b.box(x - 0.38, y, z, x + 0.38, y + 0.48, z + face * 0.26, '#dfe3e6');
    A.b.wallZ(z + face * 0.265, x - 0.28, x + 0.16, y + 0.07, y + 0.41, face, '#6e777e');
  };

  P.dish = (A, x, y, z, yaw) => {
    const b = A.b;
    b.cyl(x, y, z, 0.035, 0.035, 0.55, 6, '#7d848a');
    b.push(x, y + 0.7, z, yaw);
    b.ball(0, 0, 0, 0.46, 0.46, 0.11, '#c8ccd0', { seg: 8 });
    b.box(-0.02, -0.02, 0, 0.02, 0.02, 0.42, '#565c61');
    b.pop();
  };

  P.tank = (A, x, y, z) => {
    const b = A.b;
    for (const [dx, dz] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) b.box(x + dx - 0.04, y, z + dz - 0.04, x + dx + 0.04, y + 0.4, z + dz + 0.04, '#6a6560');
    b.cyl(x, y + 0.4, z, 0.58, 0.58, 0.95, 10, '#d9d3c2', { caps: 'top' });
    b.cyl(x, y + 1.35, z, 0.2, 0.18, 0.12, 8, '#b9b19c', { caps: 'top' });
  };

  /* باب عمارة */
  P.door = (A, cx, z, face, w, h, color) => {
    const b = A.b;
    b.box(cx - w / 2 - 0.1, 0.08, z, cx + w / 2 + 0.1, h + 0.18, z + face * 0.05, '#8b8478');
    b.box(cx - w / 2, 0.08, z, cx + w / 2, h, z + face * 0.08, color || '#5a3b24');
    b.box(cx - 0.015, 0.1, z + face * 0.08, cx + 0.015, h - 0.05, z + face * 0.095, '#2b1c10');
    b.box(cx + 0.1, h * 0.45, z + face * 0.08, cx + 0.15, h * 0.55, z + face * 0.13, '#d7b65a');
  };

  /* محل مقفول بشتر */
  P.rollShutter = (A, x0, x1, z, face, h, color) => {
    A.b.wallZ(z + face * 0.03, x0, x1, 0.08, h, face, color || '#c9d0d6', { tex: 'shutter', scale: 1.2 });
    A.b.box(x0 - 0.06, h, z, x1 + 0.06, h + 0.2, z + face * 0.12, '#5f686f');
  };

  /* عمارة كاملة: face = +1 لو في الناحية البحرية (وشها للشارع ناحية +z) */
  P.building = (A, x0, x1, face, o) => {
    const b = A.b;
    const front = o.front != null ? o.front : face > 0 ? -6 : 6;
    const back = front - face * (o.depth || 6);
    const floors = o.floors == null ? 3 : o.floors;
    const base = o.base || (o.sign ? 3.7 : 3.3);
    const fh = 2.85;
    const top = base + floors * fh;
    const from = o.from != null ? o.from : 0.08;
    const color = o.color;
    const seed = o.seed || Math.round((x0 + 100) * 13 + face * 7);
    b.box(x0, from, back, x1, top, front, color, { tex: o.tex || 'plaster', scale: 3, skip: 'ny' });
    b.box(x0 - 0.04, top, back, x1 + 0.04, top + 0.42, front + face * 0.08, shade(color, 0.78));
    const cols = Math.max(1, Math.floor((x1 - x0) / 2.1));
    const cw = (x1 - x0) / cols;
    for (let f = 0; f < floors; f++) {
      const y = base + f * fh;
      b.box(x0, y - 0.08, front, x1, y + 0.05, front + face * 0.07, shade(color, 1.16));
      for (let c = 0; c < cols; c++) {
        const cx = x0 + cw * (c + 0.5);
        const k = seed + f * 31 + c * 7;
        if (G.noise(k, 9) < 0.3 && cw > 1.7) {
          P.window(A, cx, y + 0.06, front, 0.95, 2.1, face, k);
          P.balcony(A, cx, y + 0.06, front, Math.min(cw - 0.1, 1.9), face, color);
        } else {
          P.window(A, cx, y + 0.85, front, Math.min(1.05, cw - 0.75), 1.35, face, k);
          if (G.noise(k, 11) < 0.2) P.acUnit(A, cx, y + 0.22, front, face);
        }
      }
    }
    const roofZ = front - face * Math.min(2.2, (o.depth || 6) / 2);
    if (G.noise(seed, 20) < 0.75) P.dish(A, x0 + 0.8, top + 0.4, roofZ, face > 0 ? 0.5 : 2.6);
    if (G.noise(seed, 21) < 0.5 && x1 - x0 > 2.4) P.tank(A, x1 - 1, top, roofZ - face * 0.8);
    if (o.ground === 'door') {
      const cx = (x0 + x1) / 2;
      P.door(A, cx, front, face, 1.3, 2.35);
    } else if (o.ground === 'shutter') {
      P.rollShutter(A, x0 + 0.45, x1 - 0.45, front, face, 2.55, o.shutterColor);
      if (o.sign) P.board(A, o.sign, (x0 + x1) / 2, 2.98, front + face * 0.13, face > 0 ? 0 : Math.PI, Math.min(3.6, x1 - x0 - 0.5), '#3c332b');
    }
    if (o.solid !== false) A.solid(x0, back, x1, front, top);
    return top;
  };

  P.awning = (A, x0, x1, z, face, y, c1, c2, depth) => {
    const b = A.b;
    const d = depth || 0.9;
    const zo = z + face * d, yo = y - 0.38;
    for (let x = x0, i = 0; x < x1 - 0.01; x += 0.5, i++) {
      const xe = Math.min(x1, x + 0.5);
      const col = i % 2 ? c2 : c1;
      const l = face > 0 ? x : xe, r = face > 0 ? xe : x;
      b.quad([[l, yo, zo], [r, yo, zo], [r, y, z], [l, y, z]], col);
      b.quad([[r, yo, zo], [l, yo, zo], [l, y, z], [r, y, z]], shade(col, 0.75));
      b.box(x, yo - 0.14, zo - 0.012, xe, yo, zo + 0.012, col);
    }
  };

  P.streetLamp = (A, x, side) => {
    const b = A.b;
    const z = side * 3.72;
    const hz = z - side * 0.85;
    b.cyl(x, 0.08, z, 0.085, 0.06, 4.35, 8, '#3d4449');
    b.box(x - 0.04, 4.33, z, x + 0.04, 4.41, hz, '#3d4449');
    b.box(x - 0.19, 4.24, hz - 0.2, x + 0.19, 4.38, hz + 0.2, '#2c3135');
    b.ceil(x - 0.15, hz - 0.16, x + 0.15, hz + 0.16, 4.235, '#ffe3b4', { emis: 2 });
    A.lamp(x, 3.9, hz, 11.5, '#ffb866', false, 'street');
    A.solid(x - 0.09, z - 0.09, x + 0.09, z + 0.09, 3);
  };

  P.tree = (A, x, z, s) => {
    const b = A.b;
    const k = s || 1;
    b.cyl(x, 0.08, z, 0.15 * k, 0.1 * k, 1.9 * k, 7, '#6d5135');
    b.ball(x, 2.5 * k, z, 1.0 * k, 0.78 * k, 1.0 * k, '#3f7d39', { seg: 9 });
    b.ball(x + 0.5 * k, 2.15 * k, z + 0.25 * k, 0.65 * k, 0.55 * k, 0.65 * k, '#4c9343', { seg: 8 });
    b.ball(x - 0.42 * k, 2.85 * k, z - 0.2 * k, 0.62 * k, 0.5 * k, 0.62 * k, '#5aa14b', { seg: 8 });
    A.solid(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 2);
  };

  P.chair = (A, x, z, yaw, color, opts) => {
    const b = A.b;
    b.push(x, 0.08, z, yaw);
    b.box(-0.21, 0.42, -0.21, 0.21, 0.47, 0.21, color, opts);
    b.box(-0.21, 0.47, -0.21, 0.21, 0.9, -0.16, color, opts);
    for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) b.box(dx - 0.022, 0, dz - 0.022, dx + 0.022, 0.42, dz + 0.022, shade(color, 0.8), opts);
    b.pop();
  };

  P.table = (A, x, z, r, color, opts) => {
    const b = A.b;
    b.cyl(x, 0.08, z, 0.22, 0.05, 0.05, 8, '#33373c', opts);
    b.cyl(x, 0.12, z, 0.04, 0.04, 0.66, 6, '#33373c', opts);
    b.cyl(x, 0.77, z, r, r, 0.04, 12, color, opts);
    A.solid(x - r * 0.8, z - r * 0.8, x + r * 0.8, z + r * 0.8, 0.8);
  };

  /* رف عليه علب ملونة */
  P.shelfBoxes = (A, x0, x1, y, z0, z1, seed, opts) => {
    const b = A.b;
    b.box(x0, y - 0.04, z0, x1, y, z1, '#8d8477', opts);
    const cols = ['#d94b3d', '#2f77c9', '#f0b429', '#37a06a', '#e9e6df', '#7a52b3', '#222831'];
    let x = x0 + 0.04, i = 0;
    while (x < x1 - 0.2) {
      const w = 0.18 + G.noise(seed, i * 3) * 0.28;
      const h = 0.16 + G.noise(seed, i * 3 + 1) * 0.24;
      b.box(x, y, z0 + 0.04, Math.min(x1 - 0.03, x + w), y + h, z1 - 0.04, cols[Math.floor(G.noise(seed, i * 3 + 2) * cols.length)], opts);
      x += w + 0.04;
      i++;
    }
  };

  G.Props = P;
})(typeof globalThis !== 'undefined' ? globalThis : window);
