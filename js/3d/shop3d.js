/* محلك: الواجهة والشتر، والمحل من جوه حسب مستواه وتجهيزاته، وأماكن الأجهزة والطرق. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const P = G.Props;
  const PI = Math.PI;
  const S = {};

  S.BACK = [null, -15, -18, -21, -24];
  S.CEIL = 3.23;
  S.counterSpot = { x: 4.3, z: -7.15 };
  S.employeeSpot = { x: 4.3, z: -8.95, yaw: 0 };
  S.clientSpots = [{ x: 3.6, z: -7.05 }, { x: 4.55, z: -7.05 }, { x: 2.7, z: -7.0 }, { x: 5.3, z: -6.8 }];
  S.queue = [[-1.4, -7.2], [-0.35, -7.4], [0.75, -7.25], [1.8, -7.4], [-2.4, -7.6], [-1, -8.3], [0.1, -8.45], [1.25, -8.35], [-2, -8.6], [2.3, -8.2], [3.4, -5.0], [-3.4, -5.0], [-4.6, -5.0]];
  /* من الشارع لحد جوه الباب. side = -1 جاي من الشمال و 1 من اليمين */
  S.doorPath = (side) => [[side * 9, -4.6], [side * 2, -4.8], [0, -5.25], [0, -6.9]];

  S.layout = (level) => {
    const back = S.BACK[level];
    const slots = [];
    const add = (kind, i, x, z, yaw) => slots.push({ key: kind + i, kind, x, z, yaw, back });
    for (let i = 0; i < [4, 6, 8, 10][level - 1]; i++) add('L', i, -4.65, -9.05 - 1.5 * i, -PI / 2);
    [-2.85, -1.45, -0.05].forEach((x, i) => add('B', i, x, back + 1.35, PI));
    [-10.3, -11.9, -13.5, -15.1, -16.7, -18.3, -19.9, -21.5].slice(0, level * 2).forEach((z, i) => add('R', i, 4.65, z, PI / 2));
    if (level >= 3) {
      [-10.2, -11.75, -13.3, -14.85].forEach((z, i) => {
        add('I', i, -2.5, z, PI / 2);
        add('I', i + 4, -0.3, z, -PI / 2);
      });
    }
    return slots;
  };

  /* كل جهاز له مكان ثابت بيتحفظ معاه */
  S.assign = (s) => {
    const slots = S.layout(s.shop.level);
    const used = new Set();
    const map = new Map();
    for (const d of s.devices) {
      const sl = d.slot && slots.find((x) => x.key === d.slot);
      if (sl && !used.has(sl.key)) { map.set(d.id, sl); used.add(sl.key); }
    }
    for (const d of s.devices) {
      if (map.has(d.id)) continue;
      const order = d.kind === 'console' ? ['R', 'B', 'L', 'I'] : ['L', 'B', 'I', 'R'];
      for (const k of order) {
        const sl = slots.find((x) => x.kind === k && !used.has(x.key));
        if (sl) { d.slot = sl.key; used.add(sl.key); map.set(d.id, sl); break; }
      }
    }
    return map;
  };

  /* مكان الكرسي. الكونسول بيتزق لقدّام شوية عشان التليفزيون بعيد */
  S.station = (slot, d) => {
    const st = { x: slot.x, z: slot.z, yaw: slot.yaw };
    if (d && d.kind === 'console') {
      if (slot.kind === 'R') st.x = 3.9;
      else if (slot.kind === 'L') st.x = -3.9;
      else if (slot.kind === 'B') st.z = slot.back + 1.95;
    }
    return st;
  };
  S.toWorld = (st, lx, lz) => [st.x + lx * Math.cos(st.yaw) + lz * Math.sin(st.yaw), st.z - lx * Math.sin(st.yaw) + lz * Math.cos(st.yaw)];
  S.rect = (st, x0, z0, x1, z1) => {
    const a = S.toWorld(st, x0, z0), b = S.toWorld(st, x1, z1);
    return { x0: Math.min(a[0], b[0]), z0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), z1: Math.max(a[1], b[1]) };
  };

  /* الطريق من جوه الباب لورا الكرسي */
  S.pathTo = (slot, st) => {
    const z = slot.kind === 'B' ? slot.back + 2.25 : slot.z;
    if (slot.kind === 'B') return [[0, -7.6], [1.6, -8.9], [1.6, z], [st.x, z]];
    const x = slot.kind === 'L' ? -3.55 : slot.kind === 'R' ? 2.8 : slot.yaw > 0 ? -3.55 : 0.9;
    return [[0, -7.6], [x, -8.9], [x, z]];
  };

  S.lamps = (level) => {
    const out = [];
    for (let z = -8.2; z > S.BACK[level] + 1; z -= 3.3) for (const x of [-2.9, 2.4]) out.push([x, z]);
    return out;
  };

  S.front = (A) => {
    const b = A.b;
    const blue = '#1b4fb4';
    P.building(A, -6, 6, 1, { from: 3.35, base: 4.8, floors: 3, color: '#cfb38c', solid: false, seed: 77 });
    for (const m of [-1, 1]) {
      const X = (a, c) => (m > 0 ? [a, c] : [-c, -a]);
      const wall = (a, c, y0, y1) => {
        const [x0, x1] = X(a, c);
        b.box(x0, y0, -6.15, x1, y1, -6, blue, { face: { nz: { color: y1 <= 1.1 ? '#1f6f78' : '#efe6d2', indoor: true } } });
      };
      wall(2.2, 6, 0.08, 0.9);
      wall(2.2, 6, 2.4, 3.35);
      wall(2.2, 2.8, 0.9, 2.4);
      wall(5.4, 6, 0.9, 2.4);
      const [w0, w1] = X(2.8, 5.4);
      b.box(w0 - 0.05, 0.86, -6.0, w1 + 0.05, 0.93, -5.9, '#ffd23f');
      b.box(w0, 2.4, -6.0, w1, 2.46, -5.96, '#ffd23f');
      for (let x = w0 + 0.22; x < w1 - 0.05; x += 0.26) b.box(x - 0.012, 0.93, -6.08, x + 0.012, 2.4, -6.056, '#23272c');
      b.box(w0, 1.62, -6.082, w1, 1.65, -6.058, '#23272c');
      A.solid(m * 2.2, -6.15, m * 6, -6, 3.3);
      const [d0, d1] = X(2.2, 2.28);
      b.box(d0, 0.08, -6.0, d1, 2.72, -5.955, '#ffd23f');
    }
    b.box(-2.2, 2.72, -6.15, 2.2, 3.35, -6, blue, { face: { nz: { color: '#efe6d2', indoor: true } } });
    b.floor(-2.2, -6.15, 2.2, -6, 0.083, '#928c80');
    P.board(A, 'poster_kora', -2.52, 1.78, -5.985, 0, 0.5, null);
    P.board(A, 'poster_harb', 2.52, 1.86, -5.985, 0, 0.5, null);
    P.board(A, 'poster_jazira', 5.7, 1.75, -5.985, 0, 0.5, null);
    b.box(-5.92, 1.22, -6.0, -5.5, 1.74, -5.975, '#79858c', { pick: 8 });
    b.sign(-5.71, 1.48, -5.97, 0, 0.37, 0.46, A.atlas.uv('meter'), { pick: 8 });
    b.box(-5.73, 1.74, -6.0, -5.69, 3.3, -5.975, '#2a2d30');
    A.use('meter', -6.0, 1.1, -6.1, -5.45, 1.85, -5.82, 8);
    for (const [z0, z1, out] of [[-6.0, -5.92, true], [-6.23, -6.15, false]]) {
      const o = { pick: 1, indoor: !out };
      b.box(2.31, 0.98, z0, 2.49, 1.36, z1, '#f2c230', o);
      const zf = out ? z1 : z0;
      b.box(2.375, 1.1, zf - (out ? 0 : 0.06), 2.425, 1.24, zf + (out ? 0.06 : 0), '#c0291d', o);
      A.use('shutter', 2.2, 0.85, out ? -6.0 : -6.45, 2.62, 1.55, out ? -5.78 : -6.15, 1);
    }
  };

  /* الشتر: مقفول (مع باب صغير) أو ملفوف فوق */
  S.shutter = (b, open) => {
    if (open) {
      b.box(-2.2, 2.5, -6.13, 2.2, 2.72, -5.97, '#8d979f', { pick: 1 });
      return;
    }
    const t = { tex: 'shutter', scale: 1.25, pick: 1 };
    b.wallZ(-6.05, -1.1, 2.2, 0.08, 2.72, 1, '#dbe2e8', t);
    b.wallZ(-6.09, -1.1, 2.2, 0.08, 2.72, -1, '#c3cbd2', Object.assign({ indoor: true }, t));
    b.wallZ(-6.05, -2.2, -1.1, 2.02, 2.72, 1, '#dbe2e8', t);
    b.wallZ(-6.09, -2.2, -1.1, 2.02, 2.72, -1, '#c3cbd2', Object.assign({ indoor: true }, t));
    b.box(-1.16, 0.08, -6.11, -1.08, 2.05, -6.03, '#59626a', { pick: 1 });
    b.box(-2.2, 2.0, -6.11, -1.08, 2.07, -6.03, '#59626a', { pick: 1 });
    b.box(0.3, 0.32, -6.05, 0.8, 0.42, -6.0, '#454c52', { pick: 1 });
  };

  const BUFFET_SPOTS = [
    ['water', 0, 0], ['soda', 0, 1], ['energy', 0, 2],
    ['chips', 1, 0], ['indomie', 1, 1],
    ['tea', 2, 0], ['coffee', 2, 1]
  ];
  const stockLevel = (s, id) => {
    const n = s.shop.buffet[id].stock;
    return n <= 0 ? 0 : Math.min(6, Math.max(1, Math.ceil((n / CS.DATA.buffet[id].pack) * 6)));
  };

  function buffet(A, s) {
    const b = A.b;
    const p = { indoor: true, pick: 3 };
    for (const y of [0.55, 1.05, 1.55]) b.box(-5.0, y - 0.04, -6.55, -2.95, y, -6.15, '#8a5a34', p);
    for (const x of [-5.02, -2.97]) b.box(x, 0.08, -6.55, x + 0.04, 1.95, -6.15, '#5d3c22', p);
    for (const [id, row, col] of BUFFET_SPOTS) {
      const wide = row === 0 ? 0.68 : 1.02;
      const x0 = -4.94 + col * wide, y = 0.55 + row * 0.5;
      const n = stockLevel(s, id);
      for (let i = 0; i < n; i++) {
        const x = x0 + (i % 3) * 0.19 + 0.08, z = i < 3 ? -6.46 : -6.28;
        if (id === 'water') { b.cyl(x, y, z, 0.05, 0.05, 0.24, 8, '#a9dcf2', p); b.cyl(x, y + 0.24, z, 0.02, 0.02, 0.04, 6, '#2766b0', p); }
        else if (id === 'soda') b.cyl(x, y, z, 0.055, 0.055, 0.19, 8, '#c8262d', p);
        else if (id === 'energy') b.cyl(x, y, z, 0.045, 0.045, 0.22, 8, '#2fd05a', p);
        else if (id === 'chips') b.box(x - 0.08, y, z - 0.04, x + 0.08, y + 0.24, z + 0.04, i % 2 ? '#f2b21d' : '#d8392b', p);
        else if (id === 'indomie') b.box(x - 0.08, y, z - 0.07, x + 0.08, y + 0.1, z + 0.07, '#e6791e', p);
        else if (id === 'tea') b.box(x - 0.07, y, z - 0.05, x + 0.07, y + 0.18, z + 0.05, '#c9a227', p);
        else b.cyl(x, y, z, 0.065, 0.065, 0.17, 8, '#5a3219', p);
      }
    }
    if (s.shop.upgrades.fridge) {
      b.box(-5.85, 0.08, -7.9, -5.2, 2.05, -7.0, '#c33227', p);
      b.wallX(-5.19, -7.82, -7.08, 0.35, 1.82, 1, '#bfe6f5', { indoor: true, emis: 1, pick: 3 });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) b.cyl(-5.18, 0.45 + r * 0.47, -7.72 + i * 0.18, 0.04, 0.04, 0.27, 6, ['#c8262d', '#f09a1d', '#2c7a3e', '#2766b0'][(r + i) % 4], p);
      A.solid(-5.85, -7.9, -5.15, -7.0, 2);
    } else {
      b.box(-5.85, 0.08, -7.75, -5.25, 0.62, -7.05, '#2a6fb5', p);
      b.box(-5.87, 0.62, -7.77, -5.23, 0.72, -7.03, '#eef3f6', p);
      A.solid(-5.85, -7.77, -5.23, -7.03, 0.7);
    }
    A.solid(-5.05, -6.57, -2.93, -6.15, 1.5);
    A.use('buffet', -5.1, 0.15, -6.8, -2.9, 1.95, -6.15, 3);
    A.use('buffet', -5.85, 0.1, -7.95, -5.1, 1.9, -6.95, 3);
  }

  S.interior = (A, s) => {
    const b = A.b;
    const up = s.shop.upgrades;
    const back = S.BACK[s.shop.level];
    const I = { indoor: true };
    b.floor(-5.85, back, 5.85, -6.15, 0.082, '#ffffff', { tex: 'terrazzo', scale: 1.7, indoor: true });
    b.ceil(-5.85, back, 5.85, -6.15, S.CEIL, '#f3eee1', I);
    for (const [y0, y1, col] of [[0.08, 1.1, '#1f6f78'], [1.1, S.CEIL, '#efe6d2']]) {
      b.wallX(-5.85, back, -6.15, y0, y1, 1, col, I);
      b.wallX(5.85, back, -6.15, y0, y1, -1, col, I);
      b.wallZ(back, -5.85, 5.85, y0, y1, 1, col, I);
    }
    b.box(-5.85, 1.08, back, -5.825, 1.13, -6.15, '#ffd23f', I);
    b.box(5.825, 1.08, back, 5.85, 1.13, -6.15, '#ffd23f', I);
    b.box(-5.85, 1.08, back, 5.85, 1.13, back + 0.025, '#ffd23f', I);
    A.solid(-6.05, back, -5.85, -6, 3.3);
    A.solid(5.85, back, 6.05, -6, 3.3);
    A.solid(-6.05, back - 0.4, 6.05, back, 3.3);

    /* الكاونتر وكمبيوتر الإدارة */
    const pc = { indoor: true, pick: 2 };
    b.box(3.3, 0.08, -8.35, 5.2, 1.02, -7.75, '#70452a', pc);
    b.box(3.24, 1.02, -8.42, 5.26, 1.07, -7.7, '#d9b97c', pc);
    b.box(3.4, 0.62, -7.75, 5.1, 0.74, -7.735, '#ffd23f', pc);
    b.box(4.05, 1.07, -8.04, 4.7, 1.12, -7.9, '#202329', pc);
    b.box(4.02, 1.14, -8.0, 4.72, 1.56, -7.95, '#17191e', pc);
    b.sign(4.37, 1.35, -8.002, PI, 0.64, 0.37, A.atlas.uv('screen_idle'), { emis: 1, indoor: true, pick: 2 });
    b.box(4.1, 1.07, -8.36, 4.62, 1.095, -8.18, '#33373f', pc);
    b.box(4.82, 1.07, -8.2, 5.15, 1.18, -7.85, '#8d9399', pc);
    A.solid(3.24, -8.42, 5.26, -7.7, 1.07);
    A.use('pc', 3.2, 0.5, -8.5, 5.3, 1.75, -7.65, 2);

    P.board(A, 'prices', 5.82, 1.84, -7.25, -PI / 2, 1.15, '#ffd23f', { indoor: true, pick: 7 });
    A.use('prices', 5.35, 1.35, -7.9, 5.86, 2.4, -6.6, 7);
    P.board(A, 'credit', 5.82, 2.76, -7.25, -PI / 2, 0.95, '#6d1a14', I);

    const rt = { indoor: true, pick: 9 };
    b.box(5.66, 2.2, -9.1, 5.85, 2.31, -8.75, '#23262d', rt);
    for (const z of up.router ? [-9.07, -8.92, -8.78] : [-9.05]) b.box(5.77, 2.31, z, 5.79, up.router ? 2.62 : 2.52, z + 0.02, '#111317', rt);
    A.use('router', 5.4, 1.9, -9.25, 5.86, 2.65, -8.6, 9);

    buffet(A, s);

    const br = { indoor: true, pick: 6 };
    b.cyl(5.72, 0.25, -9.55, 0.018, 0.018, 1.25, 6, '#a9763f', br);
    b.box(5.55, 0.08, -9.72, 5.83, 0.3, -9.38, '#d8b04a', br);
    A.use('broom', 5.35, 0, -9.75, 5.86, 1.55, -9.35, 6);

    /* ترابيزة الورشة */
    const wb = { indoor: true, pick: 4 };
    b.box(2.5, 0.8, back + 0.14, 4.9, 0.86, back + 0.95, '#a87542', wb);
    for (const x of [2.55, 4.78]) for (const z of [back + 0.2, back + 0.82]) b.box(x, 0.08, z, x + 0.07, 0.8, z + 0.07, '#3c4147', wb);
    b.box(2.5, 1.2, back + 0.001, 4.9, 2.35, back + 0.05, '#c9a56d', wb);
    for (let i = 0; i < 9; i++) {
      const x = 2.65 + i * 0.25;
      b.box(x, 1.55 + (i % 3) * 0.12, back + 0.05, x + 0.04, 2.1, back + 0.075, i % 2 ? '#c0392b' : '#2c3138', wb);
      b.box(x - 0.03, 2.1, back + 0.05, x + 0.07, 2.17, back + 0.08, '#7e878e', wb);
    }
    b.box(2.75, 0.86, back + 0.3, 3.7, 0.87, back + 0.85, '#2d6a58', wb);
    b.cyl(4.65, 0.86, back + 0.4, 0.09, 0.09, 0.03, 10, '#2c3138', wb);
    b.box(4.63, 0.89, back + 0.38, 4.67, 1.3, back + 0.42, '#2c3138', wb);
    b.box(4.35, 1.27, back + 0.36, 4.68, 1.35, back + 0.55, '#f0c33c', wb);
    b.ceil(4.38, back + 0.39, 4.58, back + 0.52, 1.268, '#fff4cf', { emis: 1, indoor: true, pick: 4 });
    const waiting = Math.min(3, s.workshop.jobs.filter((j) => !j.deviceId && j.status !== 'new').length + s.workshop.orders.filter((o) => o.status !== 'new').length);
    for (let i = 0; i < waiting; i++) {
      const x = 2.85 + i * 0.5;
      b.box(x, 0.87, back + 0.36, x + 0.24, 1.33, back + 0.78, ['#1c1f25', '#d9dde1', '#3a2f55'][i], wb);
      b.box(x + 0.05, 1.22, back + 0.78, x + 0.09, 1.26, back + 0.79, '#36e08a', { emis: 1, indoor: true });
    }
    A.solid(2.5, back + 0.14, 4.9, back + 0.95, 0.9);
    A.use('bench', 2.4, 0.4, back, 5.0, 1.9, back + 1.1, 4);

    const cu = { indoor: true, pick: 5 };
    b.box(5.12, 0.08, back + 0.28, 5.85, 0.45, back + 1.85, '#5b4a8a', cu);
    b.box(5.62, 0.45, back + 0.28, 5.85, 1.0, back + 1.85, '#4d3e77', cu);
    for (const z of [back + 0.28, back + 1.68]) b.box(5.12, 0.45, z, 5.62, 0.68, z + 0.17, '#4d3e77', cu);
    b.box(5.2, 0.45, back + 0.5, 5.6, 0.55, back + 0.98, '#e8b23c', cu);
    A.solid(5.12, back + 0.28, 5.85, back + 1.85, 0.8);
    A.use('couch', 4.9, 0, back + 0.2, 5.86, 1.15, back + 1.95, 5);

    /* التجهيزات */
    const acs = Number(up.ac) || 0;
    for (const [x, z, face] of [[-5.85, -9.9, 1], [5.85, -12.6, -1]].slice(0, acs)) {
      b.box(x, 2.55, z - 0.62, x + face * 0.26, 2.98, z + 0.62, '#f2f5f7', I);
      b.box(x + face * 0.255, 2.58, z - 0.55, x + face * 0.275, 2.66, z + 0.55, '#5d686f', I);
      b.box(x + face * 0.255, 2.84, z + 0.35, x + face * 0.275, 2.87, z + 0.45, '#43f0a0', { emis: 1, indoor: true });
    }
    if (up.tv) {
      b.box(-5.85, 2.02, -9.45, -5.76, 2.92, -7.95, '#101114', I);
      b.sign(-5.755, 2.47, -8.7, PI / 2, 1.42, 0.82, A.atlas.uv('screen_match'), { emis: 1, indoor: true });
      A.lamp(-5.2, 2.4, -8.7, 3.2, '#8fd0ff', true, 'shop');
    }
    if (up.printer) {
      b.box(3.36, 1.07, -8.28, 3.88, 1.36, -7.86, '#e8eaee', pc);
      b.box(3.44, 1.36, -8.2, 3.8, 1.38, -8.0, '#ffffff', pc);
      b.box(3.7, 1.22, -7.862, 3.8, 1.26, -7.85, '#3ae07a', { emis: 1, indoor: true });
    }
    if (up.ups) {
      b.box(5.42, 0.08, -8.95, 5.82, 0.55, -8.55, '#24272e', I);
      b.box(5.41, 0.4, -8.8, 5.42, 0.44, -8.7, '#48f090', { emis: 1, indoor: true });
    }
    if (up.camera) {
      for (const [x, z] of [[-5.6, -6.45], [5.6, -6.45], [0, back + 0.45]]) {
        b.ball(x, S.CEIL - 0.05, z, 0.12, 0.1, 0.12, '#17191d', { seg: 8, indoor: true });
        b.ball(x, S.CEIL - 0.12, z, 0.025, 0.025, 0.025, '#ff3434', { seg: 6, emis: 1, indoor: true });
      }
      b.box(-5.95, 2.92, -6.0, -5.7, 3.08, -5.72, '#e8ebee');
      b.box(-5.9, 2.95, -5.72, -5.75, 3.05, -5.69, '#15171c');
    }
    if (up.generator) {
      b.box(-4.9, 0.18, -5.98, -3.9, 0.75, -5.48, '#e0b01c');
      b.box(-4.85, 0.75, -5.93, -4.35, 0.92, -5.53, '#c23a24');
      for (const x of [-4.82, -4.04]) b.ball(x, 0.2, -5.52, 0.13, 0.13, 0.06, '#202225', { seg: 8 });
      A.solid(-4.95, -6.0, -3.85, -5.45, 0.9);
    }
    P.board(A, 'sign_shop', 0, 3.98, -5.84, 0, 6.4, '#0f2f78', up.sign ? { emis: 3 } : undefined);
    if (up.sign) {
      for (let x = -3.3; x <= 3.31; x += 0.33) for (const y of [3.33, 4.64]) b.ball(x, y, -5.83, 0.035, 0.035, 0.035, '#ffe27a', { seg: 6, emis: 2 });
      A.lamp(0, 3.0, -4.8, 6.5, '#ffd970', false, 'sign');
    }

    P.board(A, 'nosmoke', 0.95, 2.78, back + 0.02, 0, 0.95, null, I);
    const games = ['asateer', 'madina', 'zilal', 'qabda', 'sibaq', 'maka3b', 'mamalek', 'kora'];
    for (let i = 0, z = -10.9; z > back + 1; i++, z -= 3.05) P.board(A, 'poster_' + games[i % games.length], -5.83, 2.3, z, PI / 2, 0.56, null, I);
    for (let i = 0, z = -11.1; z > back + 2.3; i++, z -= 3.2) {
      if (acs > 1 && Math.abs(z + 12.6) < 1.1) continue;
      P.board(A, 'poster_' + games[(i + 3) % games.length], 5.83, 2.25, z, -PI / 2, 0.56, null, I);
    }
  };

  /* لو أي حاجة من دي اتغيرت المحل بيتبني من جديد */
  S.signature = (s) => JSON.stringify([
    s.shop.level, s.shop.upgrades, s.shop.name, s.shop.policy.credit, s.shop.prices,
    BUFFET_SPOTS.map(([id]) => stockLevel(s, id)),
    s.workshop.jobs.filter((j) => !j.deviceId && j.status !== 'new').length + s.workshop.orders.filter((o) => o.status !== 'new').length
  ]);

  G.Shop = S;
})(typeof globalThis !== 'undefined' ? globalThis : window);
