/* رسم أماكن اللعب: مكتب بحواف مدورة وشاشة رفيعة وكيبورد وماوس وكيسة وكرسي بقاعدة نجمة، أو كونسول وتليفزيون. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const M = G.M;
  const PI = Math.PI;

  const base = M.create();
  const mat = M.create();
  let R = null;
  let opt = null;

  function put(shape, color, x, y, z, w, h, d, extra) {
    M.copy(mat, base);
    M.move(mat, x, y, z);
    M.size(mat, w, h, d);
    R.add(shape, mat, color, extra ? Object.assign({}, opt, extra) : opt);
  }
  /* نفس put بس مع دوران حوالين الرأسي والأفقي */
  function putR(shape, color, x, y, z, w, h, d, ry, rx, extra) {
    M.copy(mat, base);
    M.move(mat, x, y, z);
    if (ry) M.rotY(mat, ry);
    if (rx) M.rotX(mat, rx);
    M.size(mat, w, h, d);
    R.add(shape, mat, color, extra ? Object.assign({}, opt, extra) : opt);
  }
  /* لوحة من أطلس التفاصيل: أفقية على المكتب أو رأسية، وشها ناحية اللاعب */
  function plate(key, x, y, z, w, h, d, flat, extra) {
    M.copy(mat, base);
    M.move(mat, x, y, z);
    M.rotY(mat, PI);
    M.size(mat, w, h, d);
    R.detail(mat, G.detail.rect(key), Object.assign({}, opt, flat ? { flat: true } : null, extra));
  }
  /* شاشة وشها ناحية اللاعب (عكس اتجاه الكرسي). dev = الخلفية من أطلس خامات الأجهزة */
  function screen(rect, x, y, z, w, h, on, dev) {
    M.copy(mat, base);
    M.move(mat, x, y, z);
    M.rotY(mat, PI);
    M.size(mat, w, h, 1);
    const o = Object.assign({}, opt, { emis: on ? 1 : 0 });
    if (dev) R.dev(mat, rect, o);
    else R.quad(mat, rect, o);
  }
  /* لوحة من أطلس خامات الأجهزة بدوران حوالين الرأسي */
  function devq(rect, x, y, z, w, h, ry, extra, color) {
    M.copy(mat, base);
    M.move(mat, x, y, z);
    M.rotY(mat, ry);
    M.size(mat, w, h, 1);
    R.dev(mat, rect, Object.assign({}, opt, extra), color);
  }
  /* إطار محلي: كل اللي بيترسم جواه بيتحرك ويلف مع بعض (زي الكيسة المايلة على المكتب) */
  const saved = [M.create(), M.create(), M.create()];
  let depth = 0;
  function frame(x, y, z, ry, fn) {
    const s = saved[depth++];
    M.copy(s, base);
    M.move(base, x, y, z);
    if (ry) M.rotY(base, ry);
    fn();
    M.copy(base, s);
    depth--;
  }

  /* كرسي دوّار: قاعدة نجمة وعجل وعمود وسادة */
  function star(color, spread) {
    const z = spread;
    put('cyl', '#55595f', 0, 0.2, z, 0.06, 0.32, 0.06, { rough: 0.3, metal: 1 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2 + 0.3;
      putR('rbox', color, Math.sin(a) * 0.15, 0.045, z + Math.cos(a) * 0.15, 0.045, 0.03, 0.3, a, 0, { round: 0.012 });
      put('ball', '#17181a', Math.sin(a) * 0.29, 0.03, z + Math.cos(a) * 0.29, 0.05, 0.05, 0.05);
    }
  }

  function chair(type, taken) {
    const z = taken ? -0.02 : -0.08;
    if (type === 'gaming') {
      put('rbox', '#17181c', 0, 0.445, z, 0.5, 0.09, 0.5, { rough: 0.7, round: 0.03 });
      for (const s of [-1, 1]) put('rbox', '#d12a35', s * 0.2, 0.46, z + 0.0, 0.07, 0.07, 0.46, { rough: 0.7, round: 0.025 });
      putR('rbox', '#17181c', 0, 0.92, z - 0.27, 0.5, 0.85, 0.1, 0, -0.1, { rough: 0.7, round: 0.04 });
      for (const s of [-1, 1]) putR('rbox', '#d12a35', s * 0.2, 0.92, z - 0.255, 0.1, 0.8, 0.08, 0, -0.1, { rough: 0.7, round: 0.03 });
      putR('rbox', '#d12a35', 0, 1.36, z - 0.33, 0.28, 0.16, 0.1, 0, -0.1, { rough: 0.7, round: 0.05 });
      for (const s of [-1, 1]) {
        put('rbox', '#2a2c33', s * 0.29, 0.66, z - 0.02, 0.05, 0.03, 0.3, { rough: 0.5, round: 0.012 });
        put('rbox', '#2a2c33', s * 0.29, 0.56, z - 0.04, 0.025, 0.2, 0.03, { rough: 0.5, round: 0.01 });
      }
      star('#25272d', z);
    } else if (type === 'office') {
      put('rbox', '#24272e', 0, 0.445, z, 0.47, 0.08, 0.46, { rough: 0.85, round: 0.03 });
      putR('rbox', '#24272e', 0, 0.82, z - 0.24, 0.43, 0.46, 0.055, 0, -0.08, { rough: 0.85, round: 0.025 });
      put('rbox', '#3c414b', 0, 0.55, z - 0.19, 0.06, 0.18, 0.05, { rough: 0.4 });
      for (const s of [-1, 1]) put('rbox', '#2e3138', s * 0.26, 0.62, z - 0.02, 0.035, 0.025, 0.24, { rough: 0.5, round: 0.01 });
      star('#303238', z);
    } else {
      /* كرسي بلاستيك أبيض بأرجل معدن */
      put('rbox', '#ece8dd', 0, 0.445, z, 0.44, 0.045, 0.42, { rough: 0.45, round: 0.018 });
      putR('rbox', '#ece8dd', 0, 0.78, z - 0.2, 0.43, 0.34, 0.035, 0, -0.1, { rough: 0.45, round: 0.016 });
      for (const sx of [-0.19, 0.19]) {
        put('cyl', '#b8b3a6', sx, 0.575, z - 0.205, 0.024, 0.2, 0.024, { rough: 0.3, metal: 1 });
        for (const sz of [-0.18, 0.18]) put('cyl', '#b8b3a6', sx, 0.21, z + sz, 0.024, 0.43, 0.024, { rough: 0.3, metal: 1 });
      }
    }
  }

  const MONITOR = { mon_19: [0.45, 0.31], mon_24: [0.6, 0.36], mon_165: [0.67, 0.39] };

  /* شاشة مقوسة (1800R): شرايح صغيرة كل واحدة مايلة شوية، والبرواز وراها */
  function curvedScreen(rect, cy, w, h, on, dev) {
    const N = 7, Rc = 1.8, z0 = 0.9485, seg = w / N;
    put('rbox', '#101113', 0, cy, z0 + 0.016, w + 0.03, h + 0.03, 0.032, { rough: 0.3, round: 0.008 });
    for (let j = 0; j < N; j++) {
      const phi = (((j + 0.5) / N) - 0.5) * w / Rc;
      const x = -Math.sin(phi) * Rc, z = z0 - Rc * (1 - Math.cos(phi));
      const r = [rect[0] + rect[2] * j / N, rect[1], rect[2] / N, rect[3]];
      M.copy(mat, base);
      M.move(mat, x, cy, z - 0.001);
      M.rotY(mat, PI - phi);
      M.size(mat, seg * 1.006, h, 1);
      const o = Object.assign({}, opt, { emis: on ? 1 : 0 });
      if (dev) R.dev(mat, r, o); else R.quad(mat, r, o);
      /* حتة من البرواز ورا الشريحة عشان الحوافي متفضلش مفتوحة */
      M.copy(mat, base);
      M.move(mat, x, cy, z + 0.015);
      M.rotY(mat, PI - phi);
      M.size(mat, seg * 1.01 + (j === 0 || j === N - 1 ? 0.03 : 0), h + 0.03, 0.03);
      R.add('rbox', mat, '#101113', Object.assign({}, opt, { rough: 0.3, round: 0.006 }));
    }
  }

  /* كيسة طويلة (ATX). style = ستايل الكيسة الزجاج بمراوح RGB، من غيره كيسة سادة بشبك */
  function tower(d, o, style, old, rgb) {
    const DA = CS.DevArt, W = 0.21, Hh = 0.46, Dp = 0.44, zf = -Dp / 2, on = o.on;
    put('rbox', style ? '#0d0e12' : old ? '#cfc9b8' : '#17191e', 0, Hh / 2, 0, W, Hh, Dp, { rough: 0.42, round: 0.012 });
    for (const sx of [-0.08, 0.08]) for (const sz of [-0.17, 0.17]) put('rbox', '#050506', sx, -0.004, sz, 0.026, 0.014, 0.03, { round: 0.004 });
    if (style) {
      const ex = { emis: on ? 1 : 0, rough: on ? 0.5 : 0.2 };
      devq(DA.rect(style.front), 0, Hh / 2, zf - 0.0012, W - 0.014, Hh - 0.022, PI, ex, on ? '#ffffff' : '#2d2f37');
      devq(DA.rect(style.side), W / 2 + 0.0012, Hh / 2 - 0.002, 0, Dp - 0.045, Hh - 0.03, PI / 2, ex, on ? '#e2e2e2' : '#25272e');
      put('rbox', on ? '#38f088' : '#44484e', 0.075, Hh - 0.012, zf - 0.002, 0.016, 0.008, 0.004, { emis: on ? 1 : 0, round: 0.002 });
    } else if (rgb) {
      /* بدون خامات: مراوح بتلمع بالتوروس زي الأول */
      const col = o.category === 'ultra' ? '#33e6ff' : '#ff3b52';
      for (const fy of [0.1, 0.23, 0.36]) putR('torus', col, 0, fy, zf - 0.002, 0.13, 0.13, 0.13, 0, PI / 2, { emis: on ? 1 : 0, rough: 0.3 });
    } else {
      plate('mesh', 0, Hh * 0.38, zf - 0.0012, W * 0.8, Hh * 0.5, 1, false);
      put('rbox', old ? '#8b8577' : '#0b0c0f', 0, Hh * 0.82, zf - 0.002, W * 0.8, 0.034, 0.004, { round: 0.002 });
      put('rbox', old ? '#8b8577' : '#0b0c0f', 0, Hh * 0.92, zf - 0.002, W * 0.8, 0.02, 0.004, { round: 0.002 });
      put('rbox', on ? '#38f088' : '#44484e', 0.07, Hh * 0.7, zf - 0.002, 0.016, 0.008, 0.004, { emis: on ? 1 : 0, round: 0.002 });
    }
    if (d.dust > 55) put('rbox', '#9a8a6c', 0, Hh + 0.003, 0, W - 0.012, 0.008, Dp - 0.02, { round: 0.003 });
  }

  /* كيسة صغيرة (SFF مكتبية): واقفة جنب الشاشة زي أجهزة الشركات */
  function sff(d, o, old) {
    const W = 0.1, Hh = 0.29, Dp = 0.31, zf = -Dp / 2, on = o.on;
    put('rbox', old ? '#cfc9b8' : '#1c1e23', 0, Hh / 2, 0, W, Hh, Dp, { rough: 0.4, round: 0.01 });
    for (const sx of [-0.035, 0.035]) for (const sz of [-0.11, 0.11]) put('rbox', '#050506', sx, -0.004, sz, 0.02, 0.012, 0.02, { round: 0.003 });
    put('rbox', '#0b0c0f', 0, Hh * 0.8, zf - 0.0015, W * 0.84, 0.012, 0.004, { round: 0.002 });
    put('rbox', old ? '#a9a393' : '#9ca2ab', 0, Hh * 0.52, zf - 0.0015, W * 0.9, 0.026, 0.004, { round: 0.002 });
    for (const sx of [-0.022, 0.022]) for (const sy of [0.68, 0.73]) put('rbox', '#06070a', sx, Hh * sy, zf - 0.0015, 0.014, 0.007, 0.004, { round: 0.001 });
    plate('mesh', 0, Hh * 0.24, zf - 0.0012, W * 0.84, Hh * 0.38, 1, false);
    put('ball', '#d4d8de', -0.024, Hh * 0.91, zf - 0.002, 0.016, 0.016, 0.006);
    put('rbox', on ? '#38f088' : '#44484e', 0.02, Hh * 0.91, zf - 0.002, 0.012, 0.006, 0.004, { emis: on ? 1 : 0, round: 0.001 });
    if (d.dust > 55) put('rbox', '#9a8a6c', 0, Hh + 0.003, 0, W - 0.01, 0.007, Dp - 0.02, { round: 0.003 });
  }

  /* سماعة جيمنج على حامل */
  function headset(on, col) {
    put('cyl', '#111216', 0, 0.006, 0, 0.085, 0.012, 0.085, { rough: 0.4 });
    put('cyl', '#1a1b20', 0, 0.09, 0, 0.014, 0.18, 0.014, { rough: 0.3, metal: 1 });
    put('rbox', '#16171b', 0, 0.205, 0, 0.17, 0.024, 0.045, { round: 0.011, rough: 0.6 });
    for (const s of [-1, 1]) {
      put('rbox', '#16171b', s * 0.083, 0.165, 0, 0.022, 0.07, 0.045, { round: 0.01, rough: 0.6 });
      put('rbox', '#1a1b20', s * 0.096, 0.115, 0, 0.034, 0.08, 0.068, { round: 0.016, rough: 0.55 });
      put('rbox', '#0e0f12', s * 0.077, 0.115, 0, 0.012, 0.07, 0.058, { round: 0.006, rough: 0.9 });
      put('rbox', col, s * 0.1135, 0.115, 0, 0.004, 0.05, 0.05, { emis: on ? 1 : 0, round: 0.02 });
    }
  }

  function pc(d, cat, o) {
    const ultra = cat === 'ultra', gaming = cat === 'gaming', rgb = ultra || gaming;
    const wood = ultra ? '#1b1d23' : gaming ? '#252932' : '#a8794b';
    const side = ultra || gaming ? '#14151a' : '#7a4e2e';
    put('rbox', wood, 0, 0.745, 0.73, 1.22, 0.04, 0.68, { rough: ultra || gaming ? 0.35 : 0.42, round: 0.012 });
    for (const s of [-1, 1]) put('rbox', side, s * 0.585, 0.37, 0.73, 0.04, 0.72, 0.62, { rough: 0.5, round: 0.01 });
    put('rbox', side, 0, 0.56, 1.03, 1.12, 0.3, 0.02, { rough: 0.5, round: 0.008 });
    if (rgb) put('rbox', ultra ? '#33e6ff' : '#ff3b52', 0, 0.728, 0.398, 1.2, 0.012, 0.008, { emis: 1, round: 0.004 });

    /* الشاشة: رفيعة، وللجيمنج رجل على شكل V، والغالية مقوسة */
    const size = MONITOR[d.parts.monitor] || MONITOR.mon_19;
    const cy = 0.89 + size[1] / 2;
    if (rgb) {
      for (const s of [-1, 1]) putR('rbox', '#0f1013', s * 0.063, 0.7715, 0.884, 0.018, 0.013, 0.26, -s * 0.55, 0, { rough: 0.3, round: 0.005 });
      put('rbox', '#14151a', 0, 0.836, 0.985, 0.05, 0.145, 0.03, { rough: 0.35, round: 0.01 });
    } else {
      put('cyl', '#17181c', 0, 0.771, 0.955, 0.2, 0.012, 0.2, { rough: 0.35 });
      put('rbox', '#1d1e22', 0, 0.84, 0.975, 0.045, 0.15, 0.028, { rough: 0.35, round: 0.01 });
    }
    if (d.parts.monitor === 'mon_165') curvedScreen(o.rect, cy, size[0], size[1], o.on, o.dev);
    else {
      put('rbox', d.parts.monitor === 'mon_19' ? '#2c2e33' : '#101113', 0, cy, 0.965, size[0] + 0.03, size[1] + 0.03, 0.032, { rough: 0.3, round: 0.008 });
      screen(o.rect, 0, cy, 0.9485, size[0], size[1], o.on, o.dev);
    }
    if (ultra || (gaming && (o.pick & 1))) {
      /* كاميرا ويب فوق الشاشة */
      put('rbox', '#0e0f12', 0, cy + size[1] / 2 + 0.028, 0.972, 0.07, 0.024, 0.03, { rough: 0.4, round: 0.008 });
      put('ball', '#050608', 0, cy + size[1] / 2 + 0.03, 0.9535, 0.016, 0.016, 0.008);
      put('rbox', o.on ? '#38f088' : '#44484e', 0.024, cy + size[1] / 2 + 0.03, 0.9535, 0.005, 0.005, 0.004, { emis: o.on ? 1 : 0, round: 0.002 });
    }

    const game = d.parts.periph === 'per_game' || rgb;
    put('rbox', '#14151a', 0.05, 0.7775, 0.5, 0.44, 0.02, 0.16, { rough: 0.5, round: 0.006 });
    plate(game ? 'keyboard_rgb' : 'keyboard', 0.05, 0.7882, 0.5, 0.42, 1, 0.145, true);
    if (game) plate(ultra ? 'pad_blue' : 'pad_red', -0.25, 0.7672, 0.5, 0.3, 1, 0.23, true);
    put('rbox', '#1f2126', -0.25, 0.785, 0.5, 0.062, 0.03, 0.105, { rough: 0.4, round: 0.014 });
    if (game) put('rbox', ultra ? '#33e6ff' : '#9b4dff', -0.25, 0.794, 0.46, 0.012, 0.004, 0.02, { emis: 1, round: 0.002 });

    /* الكيسة فوق المكتب جنب الشاشة، المايلة شوية عشان الزجاج يبان */
    const old = d.parts.cpu === 'cpu_old' || d.parts.mb === 'mb_old';
    if (d.parts.case === 'case_mini') frame(-0.5, 0.765, 0.8, 0.14, () => sff(d, o, old));
    else frame(rgb ? -0.43 : -0.47, 0.765, 0.74, rgb ? 0.38 : 0.1, () => tower(d, o, rgb ? o.style : null, old, rgb));
    if (rgb) {
      frame(0.46, 0.765, 0.8, -0.35, () => headset(o.on, ultra ? '#33e6ff' : '#ff3b52'));
      if (ultra) {
        /* مايك USB على حامل */
        frame(0.5, 0.765, 0.58, 0.2, () => {
          put('cyl', '#111216', 0, 0.005, 0, 0.09, 0.01, 0.09, { rough: 0.4 });
          put('cyl', '#1a1b20', 0, 0.06, 0, 0.012, 0.11, 0.012, { rough: 0.3, metal: 1 });
          put('rbox', '#15161a', 0, 0.165, 0, 0.05, 0.13, 0.045, { round: 0.02, rough: 0.35 });
          put('rbox', '#9b4dff', 0, 0.2, -0.0235, 0.034, 0.02, 0.003, { emis: o.on ? 1 : 0, round: 0.001 });
        });
      }
    }
    if (d.fault) {
      put('rbox', '#f6d94a', 0.34, 0.8, 0.6, 0.17, 0.07, 0.015, { round: 0.004 });
      put('rbox', '#c02a20', 0.34, 0.8, 0.59, 0.12, 0.022, 0.004, { emis: 1, round: 0.002 });
    }
  }

  function consoleSet(d, o) {
    const big = d.type === 'new';
    const w = big ? 1.22 : 0.94, h = big ? 0.7 : 0.55;
    put('rbox', '#5d3f28', 0, 0.23, 1.72, 1.34, 0.46, 0.42, { rough: 0.5, round: 0.015 });
    put('rbox', '#3c2819', 0, 0.2, 1.505, 1.2, 0.18, 0.012, { rough: 0.6, round: 0.004 });
    put('rbox', '#101114', 0, 0.54 + h / 2, 1.76, w + 0.04, h + 0.04, 0.045, { rough: 0.3, round: 0.01 });
    put('rbox', '#16171a', 0, 0.495, 1.76, 0.3, 0.03, 0.16, { rough: 0.35, round: 0.01 });
    put('rbox', '#16171a', 0, 0.52, 1.76, 0.08, 0.06, 0.04, { rough: 0.35, round: 0.012 });
    screen(o.rect, 0, 0.54 + h / 2, 1.7365, w, h, o.on);
    put('rbox', big ? '#eef1f4' : '#17181c', 0.42, 0.5, 1.6, 0.36, 0.08, 0.26, { rough: 0.35, round: 0.025 });
    put('rbox', o.on ? '#4aa8ff' : '#44484e', 0.42, 0.5, 1.468, 0.1, 0.012, 0.006, { emis: o.on ? 1 : 0, round: 0.002 });
    /* دراعين الألعاب على التربيزة */
    if (!o.taken) {
      put('rbox', '#22242a', -0.4, 0.49, 1.56, 0.17, 0.05, 0.1, { rough: 0.4, round: 0.02 });
      put('rbox', '#22242a', -0.22, 0.49, 1.58, 0.17, 0.05, 0.1, { rough: 0.4, round: 0.02 });
    }
    if (d.fault) {
      put('rbox', '#f6d94a', -0.45, 0.5, 1.5, 0.17, 0.08, 0.012, { round: 0.004 });
      put('rbox', '#c02a20', -0.45, 0.5, 1.49, 0.12, 0.022, 0.004, { emis: 1, round: 0.002 });
    }
  }

  /* o: {pick, rect, on, taken, category} */
  G.drawStation = (r, d, st, o) => {
    R = r;
    opt = { indoor: true, pick: o.pick };
    M.place(base, st.x, 0.08, st.z, st.yaw);
    chair(d.chair, o.taken);
    if (d.kind === 'console') consoleSet(d, o);
    else pc(d, o.category, o);
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
