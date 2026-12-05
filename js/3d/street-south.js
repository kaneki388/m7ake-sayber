/* الناحية القبلية: الجامع والبيت والصيدلية والقهوة والكشك والجنينة، والعمارات البعيدة. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const P = G.Props;
  const S = G.Street;
  const PI = Math.PI;

  function mosque(A) {
    const b = A.b;
    const p = { pick: 17 };
    b.box(-30, 0.08, 6, -22, 5.2, 13, '#efe7d2', { tex: 'plaster', scale: 3, skip: 'ny' });
    b.box(-30.06, 5.2, 5.92, -21.94, 5.45, 13.05, '#cbb98c');
    for (let x = -29.9; x < -22.2; x += 0.55) b.box(x, 5.45, 5.95, x + 0.3, 5.75, 6.15, '#cbb98c');
    A.solid(-30, 6, -22, 13, 5.2);
    b.box(-27.15, 0.08, 5.9, -24.85, 2.85, 6, '#1f6b45', p);
    b.ball(-26, 2.85, 5.99, 1.15, 0.68, 0.09, '#1f6b45', { seg: 14, pick: 17 });
    b.box(-26.9, 0.08, 5.87, -25.1, 2.7, 5.92, '#6a4426', p);
    b.ball(-26, 2.7, 5.9, 0.9, 0.46, 0.04, '#6a4426', { seg: 14, pick: 17 });
    for (let x = -26.6; x < -25.2; x += 0.3) b.box(x, 0.15, 5.855, x + 0.025, 2.65, 5.87, '#3f2715', p);
    b.box(-27.45, 0.08, 5.5, -24.55, 0.16, 6, '#c3bba8');
    for (const x of [-28.7, -23.3]) {
      b.box(x - 0.5, 1.1, 5.94, x + 0.5, 2.6, 6, '#1f6b45');
      b.ball(x, 2.6, 5.985, 0.5, 0.34, 0.055, '#1f6b45', { seg: 12 });
      b.wallZ(5.92, x - 0.38, x + 0.38, 1.22, 2.55, -1, '#bff0c8', { emis: 2 });
    }
    P.board(A, 'sign_mosque', -26, 4.15, 5.88, PI, 3.5, '#12512f');
    b.ball(-27.2, 5.45, 10, 2.0, 1.9, 2.0, '#3c9267', { half: true, seg: 16 });
    b.cyl(-27.2, 7.3, 10, 0.04, 0.03, 0.55, 6, '#e1bc4f');
    b.ball(-27.2, 7.95, 10, 0.14, 0.14, 0.14, '#e1bc4f', { seg: 8 });
    b.cyl(-23, 5.2, 7.2, 0.58, 0.52, 5.4, 10, '#e9e0c9', { caps: false });
    b.cyl(-23, 10.45, 7.2, 0.6, 0.6, 0.14, 12, '#7dffab', { emis: 2 });
    b.cyl(-23, 10.6, 7.2, 0.82, 0.86, 0.22, 12, '#cbb98c');
    b.cyl(-23, 10.82, 7.2, 0.4, 0.36, 2.3, 10, '#efe7d2');
    b.cyl(-23, 13.1, 7.2, 0.55, 0.55, 0.16, 12, '#cbb98c');
    b.cyl(-23, 13.26, 7.2, 0.46, 0, 1.35, 10, '#3c9267');
    b.ball(-23, 14.75, 7.2, 0.15, 0.15, 0.15, '#e1bc4f', { seg: 8 });
    A.lamp(-26, 3.4, 5.0, 4.6, '#b4ffd6', false, 'mosque');
    A.use('mosque', -27.2, 0, 5.3, -24.8, 3.3, 6.05, 17);
  }

  function home(A) {
    const b = A.b;
    const I = { indoor: true };
    const wall = '#dcc29b';
    P.building(A, -18, -6, -1, { from: 3.15, base: 3.15, floors: 3, color: wall, solid: false, depth: 8 });
    for (const [x0, x1] of [[-18, -13], [-11, -6]]) {
      b.box(x0, 0.08, 6, x1, 3.15, 6.15, wall, { tex: 'plaster', scale: 3, face: { pz: { indoor: true, color: '#eadfc9' } } });
      A.solid(x0, 6, x1, 6.15, 3);
    }
    b.box(-13, 2.45, 6, -11, 3.15, 6.15, wall, { face: { pz: { indoor: true, color: '#eadfc9' }, ny: { indoor: true } } });
    b.box(-13.1, 0.08, 5.94, -13, 2.52, 6.02, '#6b4a30');
    b.box(-11, 0.08, 5.94, -10.9, 2.52, 6.02, '#6b4a30');
    b.box(-12.98, 0.09, 6.17, -12.9, 2.4, 7.1, '#5a3b24', I);
    A.solid(-13, 6.15, -12.9, 7.1, 2);
    P.window(A, -15.8, 1.0, 6, 1.5, 1.35, -1, 101);
    P.window(A, -8.4, 1.0, 6, 1.5, 1.35, -1, 102);
    P.board(A, 'sign_home', -12, 2.8, 5.9, PI, 1.4, '#0b1f40');
    b.floor(-17.85, 6.15, -6.15, 13.5, 0.083, '#ffffff', { tex: 'wood', scale: 2.2, indoor: true });
    b.floor(-13, 6, -11, 6.15, 0.083, '#b9ad98');
    b.ceil(-17.85, 6.15, -6.15, 13.5, 3.0, '#f6f1e6', I);
    b.wallX(-17.85, 6.15, 13.5, 0.08, 3, 1, '#e9dcc3', I);
    b.wallX(-6.15, 6.15, 13.5, 0.08, 3, -1, '#d6e2e8', I);
    b.wallZ(13.5, -17.85, -6.15, 0.08, 3, -1, '#e4d2b4', I);
    A.solid(-18, 6, -17.85, 13.7, 3);
    A.solid(-6.15, 6, -6, 13.7, 3);
    A.solid(-18, 13.5, -6, 13.8, 3);
    /* الصالة: كنبة وتليفزيون */
    b.floor(-16.9, 10.9, -14.1, 12.6, 0.09, '#ffffff', { tex: 'atlas', uv: A.atlas.uv('carpet'), indoor: true });
    b.box(-16.5, 0.08, 12.95, -14.5, 0.55, 13.45, '#6b4a30', I);
    b.box(-16.35, 0.72, 13.36, -14.65, 1.72, 13.45, '#101114', I);
    b.sign(-15.5, 1.22, 13.35, PI, 1.58, 0.9, A.atlas.uv('screen_match'), { emis: 1, indoor: true });
    A.solid(-16.5, 12.95, -14.5, 13.5, 1);
    const sofa = { indoor: true, pick: 19 };
    b.box(-16.65, 0.08, 9.8, -14.35, 0.45, 10.75, '#8f3d36', sofa);
    b.box(-16.65, 0.45, 9.8, -14.35, 1.05, 10.08, '#8f3d36', sofa);
    for (const x of [-16.65, -14.6]) b.box(x, 0.45, 10.08, x + 0.25, 0.72, 10.75, '#7a322c', sofa);
    for (let i = 0; i < 3; i++) b.box(-16.36 + i * 0.58, 0.45, 10.1, -15.82 + i * 0.58, 0.56, 10.73, '#a34a41', sofa);
    A.solid(-16.65, 9.8, -14.35, 10.75, 0.9);
    P.board(A, 'photo', -17.82, 1.95, 10.2, PI / 2, 1.0, '#4d3420', I);
    /* السفرة */
    const t = { indoor: true, pick: 18 };
    b.box(-11.65, 0.76, 9.8, -9.95, 0.83, 10.8, '#a4713f', t);
    for (const x of [-11.55, -10.1]) for (const z of [9.9, 10.64]) b.box(x, 0.08, z, x + 0.07, 0.76, z + 0.07, '#7c5330', t);
    for (const [x, z] of [[-11.25, 10.05], [-10.35, 10.55]]) {
      b.cyl(x, 0.83, z, 0.17, 0.17, 0.015, 12, '#fdfdfb', t);
      b.ball(x, 0.85, z, 0.1, 0.05, 0.1, '#e0a63c', { half: true, seg: 8, indoor: true, pick: 18 });
    }
    b.cyl(-10.8, 0.83, 10.3, 0.2, 0.18, 0.2, 12, '#b33a2e', t);
    A.solid(-11.65, 9.8, -9.95, 10.8, 0.85);
    P.chair(A, -10.8, 9.42, 0, '#7d5433', t);
    P.chair(A, -10.8, 11.18, PI, '#7d5433', t);
    /* المطبخ */
    b.box(-12.55, 0.08, 12.88, -9.5, 0.9, 13.5, '#d9d2c3', I);
    b.box(-12.58, 0.9, 12.84, -9.48, 0.95, 13.5, '#777b80', I);
    for (const x of [-11.9, -11.45]) b.cyl(x, 0.95, 13.15, 0.15, 0.15, 0.025, 10, '#222427', I);
    b.cyl(-11.9, 0.975, 13.15, 0.17, 0.17, 0.2, 12, '#c3c9cf', I);
    b.box(-12.5, 1.75, 13.18, -9.55, 2.4, 13.5, '#b98c5f', I);
    b.box(-13.4, 0.08, 12.82, -12.65, 1.95, 13.5, '#eef1f2', I);
    b.box(-12.74, 0.9, 12.78, -12.7, 1.6, 12.82, '#9aa3a8', I);
    A.solid(-13.4, 12.82, -9.48, 13.5, 1);
    /* أوضتك */
    b.box(-9.45, 0.08, 8.5, -9.35, 3.0, 13.5, '#e3d1b0', I);
    A.solid(-9.45, 8.5, -9.35, 13.5, 3);
    const bed = { indoor: true, pick: 20 };
    b.box(-8.25, 0.08, 11.15, -6.55, 0.45, 13.4, '#6e4b31', bed);
    b.box(-8.2, 0.45, 11.2, -6.6, 0.62, 13.3, '#e9edf2', bed);
    b.box(-8.23, 0.62, 11.18, -6.57, 0.67, 12.6, '#3f6fae', bed);
    b.box(-7.95, 0.62, 12.75, -6.85, 0.78, 13.2, '#ffffff', bed);
    b.box(-8.25, 0.08, 13.38, -6.55, 1.15, 13.48, '#5a3c26', bed);
    A.solid(-8.25, 11.15, -6.55, 13.45, 0.7);
    b.box(-9.33, 0.08, 8.6, -8.75, 2.25, 9.9, '#8a5f3c', I);
    b.box(-8.75, 0.15, 9.23, -8.74, 2.18, 9.27, '#52371f', I);
    A.solid(-9.35, 8.6, -8.75, 9.9, 2);
    const desk = { indoor: true, pick: 21 };
    b.box(-6.92, 0.73, 6.9, -6.17, 0.77, 8.35, '#9c6b3f', desk);
    for (const z of [6.95, 8.24]) b.box(-6.85, 0.08, z, -6.22, 0.73, z + 0.06, '#7c5330', desk);
    b.box(-6.32, 0.9, 7.22, -6.27, 1.36, 7.98, '#15171c', desk);
    b.box(-6.33, 0.77, 7.55, -6.25, 0.92, 7.65, '#15171c', desk);
    b.sign(-6.326, 1.13, 7.6, -PI / 2, 0.7, 0.42, A.atlas.uv('screen_idle'), { emis: 1, indoor: true, pick: 21 });
    b.box(-6.78, 0.775, 7.35, -6.56, 0.8, 7.85, '#2a2d33', desk);
    A.solid(-6.92, 6.9, -6.15, 8.35, 0.8);
    P.chair(A, -7.35, 7.6, PI / 2, '#30353d', desk);
    for (const x of [-12, -7.8]) b.cyl(x, 2.9, 10, 0.22, 0.14, 0.1, 10, '#fff0cf', { emis: 2, caps: true });
    A.lamp(-12, 2.65, 10, 7, '#ffe4b8', true, 'home');
    A.lamp(-7.8, 2.65, 9.6, 5.2, '#ffe4b8', true, 'home');
    A.lamp(-15.5, 1.3, 12.8, 3, '#9fc4ff', true, 'tv');
    A.use('home_sofa', -16.65, 0, 9.75, -14.35, 1.2, 10.8, 19);
    A.use('home_table', -11.7, 0, 9.7, -9.9, 1.25, 10.9, 18);
    A.use('home_bed', -8.3, 0, 11.1, -6.5, 1.0, 13.4, 20);
    A.use('home_desk', -7.0, 0, 6.85, -6.1, 1.5, 8.4, 21);
  }

  function pharmacy(A) {
    const b = A.b;
    P.building(A, -6, -3, -1, { from: 3.15, base: 3.15, floors: 3, color: '#e4e9ec', solid: false });
    b.box(-6, 0.08, 6, -3, 3.15, 6.15, '#e4e9ec', { tex: 'plaster', scale: 3 });
    b.wallZ(5.985, -5.65, -3.35, 0.4, 2.35, -1, '#cfeee0', { emis: 2 });
    for (let x = -5.65; x < -3.3; x += 0.575) b.box(x - 0.025, 0.4, 5.95, x + 0.025, 2.35, 5.98, '#1d7a50');
    b.box(-4.62, 1.15, 5.9, -4.38, 1.85, 5.95, '#25d07c', { emis: 1 });
    b.box(-4.85, 1.38, 5.895, -4.15, 1.62, 5.945, '#25d07c', { emis: 1 });
    P.board(A, 'sign_pharmacy', -4.5, 2.75, 5.9, PI, 2.7, '#116c45');
    A.solid(-6, 6, -3, 12, 3);
    A.lamp(-4.5, 2.2, 5.3, 3.8, '#c8ffe2', false, 'pharmacy');
  }

  function ahwa(A) {
    const b = A.b;
    const I = { indoor: true };
    P.building(A, -3, 9, -1, { from: 3.15, base: 4.45, floors: 2, color: '#bda283', solid: false, depth: 7 });
    b.floor(-3, 6, 9, 10.3, 0.083, '#ffffff', { tex: 'tiles', scale: 1, indoor: true });
    b.ceil(-3, 6, 9, 10.3, 3.14, '#e8dcc0', I);
    b.wallX(-2.999, 6, 10.3, 0.08, 3.15, 1, '#2f6d54', I);
    b.wallX(8.999, 6, 10.3, 0.08, 3.15, -1, '#2f6d54', I);
    b.wallZ(10.3, -3, 9, 0.08, 3.15, -1, '#ead9b6', I);
    b.box(-3, 0.08, 10.24, 9, 1.05, 10.299, '#7b4b28', I);
    A.solid(-3.2, 6, -3, 12, 3);
    A.solid(9, 6, 9.2, 12, 3);
    A.solid(-3, 10.3, 9, 12, 3);
    P.awning(A, -3, 9, 6, -1, 3.16, '#1d5a43', '#e6cf86', 1.15);
    P.board(A, 'sign_ahwa', 3, 3.72, 5.86, PI, 4.6, '#0b2e22');
    b.box(-0.55, 1.65, 10.2, 1.55, 2.85, 10.29, '#101114', I);
    b.sign(0.5, 2.25, 10.19, PI, 1.96, 1.1, A.atlas.uv('screen_match'), { emis: 1, indoor: true });
    P.board(A, 'menu_ahwa', 7.4, 2.15, 10.27, PI, 1.25, '#5a3720', I);
    P.shelfBoxes(A, 3.2, 5.9, 1.75, 10.0, 10.28, 88, I);
    const c = { indoor: true, pick: 16 };
    b.box(4.2, 0.08, 8.95, 8.95, 1.02, 9.42, '#6d4023', c);
    b.box(4.14, 1.02, 8.9, 8.99, 1.07, 9.47, '#caa66b', c);
    b.cyl(4.75, 1.07, 9.18, 0.2, 0.16, 0.3, 10, '#b8bec5', c);
    b.cyl(4.75, 1.37, 9.18, 0.05, 0.03, 0.08, 8, '#2b2b2b', c);
    for (let i = 0; i < 5; i++) b.cyl(5.35 + i * 0.17, 1.07, 9.12, 0.035, 0.045, 0.11, 8, '#a8471c', c);
    for (const x of [7.3, 8.1]) {
      b.cyl(x, 1.07, 9.18, 0.13, 0.09, 0.2, 10, '#3a7d8c', c);
      b.cyl(x, 1.27, 9.18, 0.018, 0.018, 0.42, 6, '#d2b45a', c);
      b.cyl(x, 1.69, 9.18, 0.09, 0.05, 0.05, 8, '#7a3b22', c);
    }
    b.box(4.1, 0.08, 9.42, 4.2, 1.02, 10.3, '#6d4023', I);
    A.solid(4.1, 8.95, 9, 9.45, 1.05);
    A.solid(4.1, 9.45, 4.2, 10.3, 1.05);
    /* ترابيزة الشلة */
    P.table(A, 1, 7.6, 0.42, '#cdb57d', { pick: 15, indoor: true });
    for (const [x, z, yaw] of [[0.3, 7.6, PI / 2], [1.7, 7.6, -PI / 2], [1, 8.32, PI], [1, 6.86, 0]]) P.chair(A, x, z, yaw, '#8a5a30', { pick: 15, indoor: true });
    for (let i = 0; i < 6; i++) b.box(0.78 + i * 0.075, 0.81, 7.5 + (i % 2) * 0.09, 0.83 + i * 0.075, 0.83, 7.61 + (i % 2) * 0.09, '#f6f3ea', { pick: 15, indoor: true });
    for (const [x, z] of [[0.75, 7.85], [1.3, 7.35]]) b.cyl(x, 0.81, z, 0.032, 0.04, 0.1, 8, '#9c3d16', { pick: 15, indoor: true });
    for (const [x, z] of [[-1.6, 7.9], [6.4, 7.1]]) {
      P.table(A, x, z, 0.36, '#b9bfc5', I);
      P.chair(A, x - 0.62, z, PI / 2, '#8a5a30', I);
      P.chair(A, x + 0.62, z, -PI / 2, '#8a5a30', I);
    }
    for (const x of [-1.7, 4.4, 7.3]) {
      P.table(A, x, 5.3, 0.3, '#c33f31');
      P.chair(A, x - 0.55, 5.35, PI / 2, '#e9e5da');
      P.chair(A, x + 0.55, 5.35, -PI / 2, '#e9e5da');
    }
    const bulbs = ['#ffd44d', '#ff6a55', '#63e07f', '#66c4ff'];
    for (let x = -2.8, i = 0; x < 9; x += 0.45, i++) b.ball(x, 2.62, 4.9, 0.05, 0.06, 0.05, bulbs[i % 4], { emis: 2, seg: 6 });
    for (const [x, z] of [[1, 8], [6.2, 8.4]]) b.cyl(x, 3.03, z, 0.2, 0.12, 0.1, 10, '#ffeec4', { emis: 2 });
    A.lamp(1, 2.75, 7.9, 6.5, '#ffd493', true, 'ahwa');
    A.lamp(6.3, 2.75, 8.4, 5.5, '#ffd493', true, 'ahwa');
    A.lamp(2.5, 2.7, 4.9, 6.5, '#ffc980', false, 'ahwa');
    A.use('ahwa_table', 0.1, 0, 6.9, 1.9, 1.35, 8.65, 15);
    A.use('ahwa_counter', 4.15, 0, 8.7, 8.95, 1.85, 9.6, 16);
  }

  function kiosk(A) {
    const b = A.b;
    const p = { pick: 23 };
    b.box(13, 0.08, 4.25, 15.5, 1.05, 4.38, '#c4342b', p);
    b.box(12.97, 1.05, 4.15, 15.53, 1.11, 4.5, '#e6d7b2', p);
    for (const x of [13, 15.38]) b.box(x, 0.08, 4.38, x + 0.12, 2.4, 5.8, '#c4342b', p);
    b.box(13.12, 0.08, 5.68, 15.38, 2.4, 5.8, '#a32a23', p);
    b.box(12.85, 2.4, 3.95, 15.65, 2.55, 5.88, '#c4342b', p);
    P.shelfBoxes(A, 13.2, 15.3, 1.35, 5.42, 5.68, 55, p);
    P.shelfBoxes(A, 13.2, 15.3, 1.85, 5.42, 5.68, 56, p);
    for (let i = 0; i < 6; i++) b.cyl(13.35 + i * 0.16, 1.11, 4.3, 0.05, 0.05, 0.22, 8, ['#c0262d', '#f08a1d', '#2c7a3e'][i % 3], p);
    P.board(A, 'sign_kiosk', 14.25, 2.78, 3.96, PI, 2.1, '#8d1f19');
    A.solid(13, 4.2, 15.5, 5.85, 2.5);
    A.lamp(14.2, 2.2, 4.6, 3.6, '#fff0cc', false, 'kiosk');
    A.use('kiosk', 13, 0, 3.8, 15.5, 2.0, 4.9, 23);
  }

  function park(A) {
    const b = A.b;
    const p = { pick: 22 };
    b.floor(22, 6, 32, 13.8, 0.082, '#ffffff', { tex: 'grass', scale: 2 });
    b.floor(26.3, 6, 27.7, 8.7, 0.086, '#ffffff', { tex: 'tiles', scale: 0.8 });
    for (const [x, z, s] of [[23.4, 7.7, 1], [30.4, 8.3, 1.15], [29.2, 12.2, 0.9], [23.9, 12.0, 1.1]]) P.tree(A, x, z, s);
    b.box(26.1, 0.5, 8.9, 27.9, 0.56, 9.35, '#8a5c34', p);
    b.box(26.1, 0.62, 9.32, 27.9, 1.05, 9.4, '#8a5c34', p);
    for (const x of [26.2, 27.74]) b.box(x, 0.08, 8.95, x + 0.07, 0.5, 9.35, '#33373c', p);
    A.solid(26.1, 8.9, 27.9, 9.4, 0.9);
    for (let i = 0; i < 40; i++) {
      const x = 22.5 + G.noise(i, 70) * 9, z = 10.4 + G.noise(i, 71) * 3;
      b.ball(x, 0.17, z, 0.07, 0.07, 0.07, ['#e8445a', '#ffd23f', '#ffffff', '#b565d9'][i % 4], { seg: 6 });
    }
    const fence = (x0, z0, x1, z1) => {
      const along = x1 - x0 > z1 - z0;
      const len = along ? x1 - x0 : z1 - z0;
      for (let d = 0; d <= len + 0.01; d += 0.5) {
        const x = along ? x0 + d : x0, z = along ? z0 : z0 + d;
        b.box(x - 0.025, 0.08, z - 0.025, x + 0.025, 1.0, z + 0.025, '#2f5a3d');
      }
      b.box(x0 - 0.02, 0.88, z0 - 0.02, (along ? x1 : x0) + 0.02, 0.94, (along ? z0 : z1) + 0.02, '#2f5a3d');
      A.solid(x0 - 0.05, z0 - 0.05, (along ? x1 : x0) + 0.05, (along ? z0 : z1) + 0.05, 1);
    };
    fence(22, 13.8, 32, 13.8);
    fence(32, 6, 32, 13.8);
    fence(22, 8.6, 22, 13.8);
    A.solid(21.9, 6, 22.05, 13.9, 1);
    A.lamp(27, 3.2, 10.8, 7, '#ffd9a0', false, 'street');
    b.cyl(27, 0.08, 11.2, 0.06, 0.05, 3.1, 8, '#3d4449');
    b.ball(27, 3.3, 11.2, 0.18, 0.18, 0.18, '#ffe3b4', { emis: 2, seg: 8 });
    A.use('park', 25.8, 0, 8.4, 28.2, 1.4, 9.6, 22);
  }

  S.south = (A) => {
    P.building(A, -45, -30, -1, { floors: 3, color: '#c4b29b', ground: 'door' });
    mosque(A);
    P.building(A, -22, -18, -1, { floors: 4, color: '#cf9f7d', ground: 'shutter', sign: 'sign_closed_shop' });
    home(A);
    pharmacy(A);
    ahwa(A);
    P.building(A, 9, 12, -1, { floors: 3, color: '#a9785e', ground: 'door' });
    P.building(A, 12, 20, -1, { floors: 4, color: '#d2c3a2', ground: 'shutter', shutterColor: '#a8c0ab' });
    kiosk(A);
    P.building(A, 20, 22, -1, { floors: 3, color: '#97a8a2' });
    park(A);
    P.building(A, 32, 45, -1, { floors: 3, color: '#c7ae8e', ground: 'door' });
    /* الراجل الكبير قاعد قدام الجامع */
    P.chair(A, -22.6, 5.45, PI, '#e8e3d6');
  };

  /* عمارات بعيدة تقفل المنظر */
  S.skyline = (A) => {
    const b = A.b;
    const cols = ['#b6a081', '#a79076', '#c4b08e', '#9e8c7a', '#bba68a', '#918c88', '#cbb799', '#ab9278'];
    const block = (x0, z0, x1, z1, h, face, seed) => {
      const color = cols[Math.floor(G.noise(seed, 1) * cols.length)];
      const brick = G.noise(seed, 2) < 0.3;
      b.box(x0, 0, z0, x1, h, z1, brick ? '#e2cfc0' : color, { tex: brick ? 'brick' : 'plaster', scale: 3, skip: 'ny' });
      const z = face > 0 ? z1 : z0;
      for (let y = 3.6, j = 0; y < h - 1.4; y += 2.9, j++) {
        for (let x = x0 + 0.7, i = 0; x < x1 - 1.4; x += 2.0, i++) {
          const n = G.noise(seed * 7 + i, j);
          b.wallZ(z + face * 0.02, x, x + 0.95, y, y + 1.25, face, n < 0.3 ? '#ffd48a' : '#4a5a6c', n < 0.3 ? { emis: 2 } : null);
        }
      }
      if (G.noise(seed, 5) < 0.55) P.tank(A, (x0 + x1) / 2, h, (z0 + z1) / 2);
      if (G.noise(seed, 6) < 0.5) P.dish(A, x0 + 1.2, h, z - face * 1, face > 0 ? 0.4 : 2.7);
    };
    let k = 200;
    for (let x = -62; x < 60;) {
      const w = 5 + G.noise(++k, 1) * 5;
      block(x, -38 - G.noise(k, 2) * 5, x + w - 0.3, -28 - G.noise(k, 3) * 2.5, 8 + G.noise(k, 4) * 10, 1, k);
      block(x, 19 + G.noise(k, 5) * 2.5, x + w - 0.3, 29 + G.noise(k, 6) * 5, 7 + G.noise(k, 7) * 9, -1, k + 500);
      x += w;
    }
    for (const side of [-1, 1]) {
      const x0 = side > 0 ? 46 : -58, x1 = side > 0 ? 58 : -46;
      block(x0, -20, x1, -6.4, 11 + G.noise(side + 9, 1) * 5, 1, 900 + side);
      block(x0, 6.4, x1, 18, 9 + G.noise(side + 9, 2) * 5, -1, 950 + side);
      /* العمارة اللي بتقفل آخر الشارع */
      const ex = side > 0 ? 61 : -72;
      const wx = side > 0 ? 60.97 : -60.97;
      for (let z = -22, k = 0; z < 22; z += 7.3, k++) {
        const h = 9 + G.noise(k, side + 40) * 7;
        b.box(ex, 0, z, ex + 11, h, z + 7.2, cols[(k * 3 + (side > 0 ? 1 : 4)) % cols.length], { tex: 'plaster', scale: 3, skip: 'ny' });
        for (let y = 3.6, j = 0; y < h - 1.4; y += 2.9, j++) {
          for (let zz = z + 0.7, i = 0; zz < z + 6; zz += 2.1, i++) {
            const n = G.noise(k * 11 + i, j + side * 3);
            b.wallX(wx, zz, zz + 0.95, y, y + 1.25, -side, n < 0.3 ? '#ffd48a' : '#4a5a6c', n < 0.3 ? { emis: 2 } : null);
          }
        }
        b.wallX(wx, z + 0.8, z + 6.4, 0.1, 2.7, -side, '#aab4bb', { tex: 'shutter', scale: 1.3 });
      }
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
