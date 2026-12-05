/* الحتة: الشارع والرصيف والناحية البحرية (العيادة، محل القطع، عربية الفول، الكشري، الحاتي). */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const P = G.Props;
  const S = {};

  S.ground = (A) => {
    const b = A.b;
    b.floor(-90, -75, 90, 75, -0.04, '#b4a083');
    b.floor(-60, -3.5, 60, 3.5, 0, '#ffffff', { tex: 'asphalt', scale: 4 });
    for (let x = -58; x < 58; x += 3.4) b.floor(x, -0.07, x + 1.7, 0.07, 0.006, '#d9d1b2');
    for (const side of [-1, 1]) {
      b.floor(-60, side > 0 ? 3.64 : -6, 60, side > 0 ? 6 : -3.64, 0.08, '#ffffff', { tex: 'pavers', scale: 2 });
      const z0 = side > 0 ? 3.5 : -3.64;
      for (let i = 0; i < 90; i++) {
        const x = -45 + i;
        b.box(x, 0, z0, x + 1, 0.095, z0 + 0.14, i % 2 ? '#e6e3da' : '#2a2c30', { skip: 'ny' });
      }
    }
    for (const [x, z] of [[-9, 0.8], [13, -1.3], [-27, 1.2]]) b.cyl(x, 0, z, 0.42, 0.42, 0.012, 12, '#33343a', { caps: 'top' });
    for (const x of [-21, -4.5, 17]) {
      b.box(x, 5.65, -6, x + 0.02, 5.67, 6, '#1b1b1d');
      b.box(x + 1.2, 5.2, -6, x + 1.22, 5.22, 6, '#1b1b1d');
    }
    for (const x of [-24, -8, 8.2, 24]) P.streetLamp(A, x, -1);
    for (const x of [-16, -1.2, 16.5, 28]) P.streetLamp(A, x, 1);
    /* حدود الحتة */
    A.solid(-34, -30, -33, 22, 3);
    A.solid(33, -30, 34, 22, 3);
  };

  /* محل مفتوح على الشارع: واجهة بعمودين وعتبة وأوضة جوه */
  S.openRoom = (A, o) => {
    const b = A.b;
    const { x0, x1, ox0, ox1, depth, wall, header } = o;
    const zb = -6 - depth;
    const inside = { indoor: true };
    for (const [a, c] of [[x0, ox0], [ox1, x1]]) {
      b.box(a, 0.08, -6.16, c, 3.35, -6, wall, { tex: 'plaster', scale: 3 });
      A.solid(a, -12, c, -6, 3.3);
    }
    b.box(ox0, 2.78, -6.16, ox1, 3.35, -6, header);
    b.floor(ox0, zb, ox1, -6, 0.083, o.floorColor || '#ffffff', { tex: 'tiles', scale: 1.2, indoor: true });
    b.ceil(ox0, zb, ox1, -6.16, 3.05, '#f1efe8', inside);
    b.wallX(ox0 + 0.001, zb, -6.16, 0.08, 3.05, 1, o.inner, inside);
    b.wallX(ox1 - 0.001, zb, -6.16, 0.08, 3.05, -1, o.inner, inside);
    b.wallZ(zb, ox0, ox1, 0.08, 3.05, 1, o.back || o.inner, inside);
    b.box((ox0 + ox1) / 2 - 0.8, 2.99, -6 - depth * 0.55, (ox0 + ox1) / 2 + 0.8, 3.04, -6 - depth * 0.55 + 0.22, '#fdfbf2', { emis: 1 });
    A.solid(ox0 - 0.2, zb, ox0, -6, 3);
    A.solid(ox1, zb, ox1 + 0.2, -6, 3);
    A.solid(ox0, zb - 0.2, ox1, zb, 3);
    A.lamp((ox0 + ox1) / 2, 2.75, -6 - depth * 0.5, 6.5, o.light || '#fff3df', true, o.group);
  };

  function clinic(A) {
    const b = A.b;
    const p = { indoor: true, pick: 11 };
    P.building(A, -30, -20, 1, { from: 3.35, base: 4.5, floors: 2, color: '#e3ebe4', solid: false });
    S.openRoom(A, { x0: -30, x1: -20, ox0: -27, ox1: -23, depth: 4.5, wall: '#e3ebe4', header: '#16845b', inner: '#d9efe4', back: '#c8e4d6', group: 'clinic', light: '#eefff6' });
    P.board(A, 'sign_clinic', -25, 3.74, -5.86, 0, 4.4, '#14603f');
    P.window(A, -28.5, 1.0, -6, 1.5, 1.3, 1, 5);
    b.box(-21.65, 1.45, -6, -21.35, 2.35, -5.96, '#c8362b');
    b.box(-21.95, 1.75, -6, -21.05, 2.05, -5.955, '#c8362b');
    b.box(-26, 0.08, -9.45, -24, 0.84, -8.75, '#b98a5a', p);
    b.box(-26.06, 0.84, -9.5, -23.94, 0.89, -8.7, '#eadfca', p);
    b.box(-25.6, 0.89, -9.2, -25.2, 0.905, -8.9, '#ffffff', p);
    b.box(-24.6, 0.89, -9.25, -24.3, 1.18, -9.2, '#2c3340', p);
    A.solid(-26, -9.45, -24, -8.75, 0.9);
    P.chair(A, -25, -10.05, 0, '#2f3c55', { indoor: true });
    P.chair(A, -25, -8.16, Math.PI, '#3d6fb0', { indoor: true });
    P.chair(A, -26.5, -7.1, Math.PI / 2, '#3d6fb0', { indoor: true });
    P.chair(A, -26.5, -7.9, Math.PI / 2, '#3d6fb0', { indoor: true });
    b.box(-23.8, 0.08, -10.4, -23.1, 0.7, -8.6, '#d7e1e8', { indoor: true });
    b.box(-23.8, 0.7, -10.4, -23.1, 0.82, -10.0, '#ffffff', { indoor: true });
    A.solid(-23.8, -10.5, -23, -8.6, 0.8);
    b.box(-25.9, 1.7, -10.49, -25.1, 2.5, -10.46, '#ffffff', { indoor: true });
    for (let i = 0; i < 4; i++) b.box(-25.75 + i * 0.03, 2.3 - i * 0.16, -10.46, -25.25 - i * 0.03, 2.38 - i * 0.18, -10.45, '#2b2b2b', { indoor: true });
    A.use('clinic', -26.1, 0, -9.6, -23.9, 1.8, -8.2, 11);
  }

  function parts(A) {
    const b = A.b;
    const inside = { indoor: true };
    const p = { indoor: true, pick: 10 };
    P.building(A, -19, -11, 1, { from: 3.35, base: 4.5, floors: 3, color: '#d8c7a2', solid: false });
    S.openRoom(A, { x0: -19, x1: -11, ox0: -18, ox1: -12, depth: 3.6, wall: '#d8c7a2', header: '#0e6e5c', inner: '#e6f0ee', back: '#2c3e50', group: 'parts' });
    P.board(A, 'sign_parts', -15, 3.74, -5.86, 0, 5.6, '#0a4a3d');
    b.box(-18, 0.08, -7.9, -12, 0.98, -7.4, '#24506b', p);
    b.box(-18, 0.98, -7.95, -12, 1.04, -7.35, '#a9dbe6', p);
    A.solid(-18, -7.9, -12, -7.4, 1.05);
    b.box(-16.6, 1.04, -7.75, -15.9, 1.12, -7.5, '#1d2026', p);
    b.cyl(-16.45, 1.12, -7.62, 0.1, 0.1, 0.025, 10, '#4a515c', p);
    b.cyl(-16.1, 1.12, -7.62, 0.1, 0.1, 0.025, 10, '#4a515c', p);
    b.box(-13.9, 1.04, -7.75, -13.5, 1.34, -7.55, '#e9edf0', p);
    for (let i = 0; i < 3; i++) P.shelfBoxes(A, -17.9, -12.1, 0.75 + i * 0.62, -9.58, -9.2, 40 + i, inside);
    for (let i = 0; i < 4; i++) {
      const px = i < 2 ? -17.75 + i * 0.5 : -13.2 + (i - 2) * 0.5;
      b.box(px, 0.08, -9.05, px + 0.36, 0.86, -8.6, '#15171c', inside);
      b.box(px + 0.04, 0.18, -8.6, px + 0.07, 0.76, -8.59, ['#ff3d6e', '#3dd8ff', '#8dff5a', '#c07bff'][i], { emis: 1 });
    }
    b.box(-18, 2.66, -6.0, -12, 2.82, -5.9, '#8b959e');
    A.use('parts', -17.2, 0, -8.7, -12.8, 1.7, -7.3, 10);
  }

  function foolCart(A) {
    const b = A.b;
    const p = { pick: 12 };
    P.building(A, 7.5, 12.5, 1, { front: -7.5, depth: 5, floors: 3, color: '#9db6a8', ground: 'door' });
    b.floor(7.5, -7.5, 12.5, -6, 0.081, '#ffffff', { tex: 'pavers', scale: 2 });
    b.box(9.05, 0.55, -5.35, 10.95, 1.0, -4.65, '#2c8a57', p);
    b.box(9.0, 1.0, -5.4, 11.0, 1.05, -4.6, '#f1dfae', p);
    b.box(9.15, 0.7, -4.65, 10.85, 0.86, -4.63, '#f6c944', p);
    for (const x of [9.4, 10.6]) for (const z of [-5.38, -4.62]) {
      b.ball(x, 0.42, z, 0.34, 0.34, 0.05, '#3b2a1b', { seg: 10 });
      b.ball(x, 0.42, z, 0.09, 0.09, 0.07, '#a9a9a9', { seg: 6 });
    }
    b.cyl(9.5, 1.05, -5.0, 0.25, 0.2, 0.34, 10, '#b9854a', p);
    b.ball(9.5, 1.4, -5.0, 0.13, 0.09, 0.13, '#8a5c30', p);
    b.cyl(10.25, 1.05, -4.98, 0.3, 0.32, 0.08, 12, '#3f444b', p);
    for (let i = 0; i < 7; i++) b.ball(10.25 + Math.cos(i * 0.9) * (i ? 0.17 : 0), 1.15, -4.98 + Math.sin(i * 0.9) * (i ? 0.17 : 0), 0.06, 0.035, 0.06, '#7a4d1e', { seg: 6, pick: 12 });
    b.cyl(10.75, 1.05, -4.82, 0.17, 0.17, 0.16, 10, '#d8a75a', p);
    for (const x of [9.05, 10.95]) for (const z of [-5.35, -4.65]) b.box(x - 0.02, 1.05, z - 0.02, x + 0.02, 2.28, z + 0.02, '#5d4630');
    P.awning(A, 8.85, 11.15, -5.55, 1, 2.62, '#c0392b', '#f7efe0', 1.1);
    P.board(A, 'sign_fool', 10, 2.84, -5.45, 0, 2.0, '#123f28');
    P.board(A, 'menu_fool', 11.7, 1.9, -7.46, 0, 1.1, '#5d4630');
    A.solid(8.95, -5.45, 11.05, -4.55, 1.1);
    A.lamp(10, 2.2, -4.9, 4.5, '#ffd596', false, 'food');
    A.use('fool', 8.9, 0, -5.8, 11.2, 1.7, -4.5, 12);
  }

  function koshary(A) {
    const b = A.b;
    const p = { indoor: true, pick: 13 };
    P.building(A, 13, 20, 1, { from: 3.35, base: 4.45, floors: 2, color: '#e6c69b', solid: false });
    S.openRoom(A, { x0: 13, x1: 20, ox0: 13.5, ox1: 19.5, depth: 3.2, wall: '#e6c69b', header: '#a82a22', inner: '#fbf1dd', back: '#f3d9a8', group: 'food' });
    P.board(A, 'sign_koshary', 16.5, 3.74, -5.86, 0, 4.4, '#5c100c');
    P.awning(A, 13.5, 19.5, -6, 1, 2.84, '#bd2f26', '#fdf0d6', 0.75);
    b.box(13.5, 0.08, -6.62, 19.5, 1.0, -6.18, '#a82a22', p);
    b.box(13.5, 1.0, -6.68, 19.5, 1.05, -6.12, '#d9dde1', p);
    for (let i = 0; i < 5; i++) {
      const x = 14.4 + i * 1.05;
      b.cyl(x, 1.05, -6.4, 0.24, 0.26, 0.26, 12, '#c3c9cf', p);
      b.ball(x, 1.3, -6.4, 0.2, 0.09, 0.2, ['#e8dcc0', '#c9a36a', '#b5361f', '#6d4423', '#efe9d6'][i], { seg: 8, pick: 13, indoor: true, half: true });
    }
    P.board(A, 'menu_koshary', 17.9, 2.25, -9.17, 0, 1.25, '#5c100c', { indoor: true });
    P.shelfBoxes(A, 13.7, 16.8, 1.55, -9.18, -8.9, 71, { indoor: true });
    A.solid(13.5, -6.62, 19.5, -6.12, 1.05);
    A.use('koshary', 15, 0, -6.8, 18, 1.7, -5.9, 13);
  }

  function grill(A) {
    const b = A.b;
    const p = { indoor: true, pick: 14 };
    P.building(A, 21, 30, 1, { from: 3.35, base: 4.45, floors: 3, color: '#c9b39b', solid: false });
    S.openRoom(A, { x0: 21, x1: 30, ox0: 21.5, ox1: 29.5, depth: 3.4, wall: '#c9b39b', header: '#3a130d', inner: '#8d4d36', back: '#5b2c20', group: 'food', light: '#ffe2bd' });
    P.board(A, 'sign_grill', 25.5, 3.74, -5.86, 0, 4.4, '#1d0905');
    b.box(24.2, 0.08, -6.6, 29.5, 0.98, -6.18, '#5f2f20', p);
    b.box(24.2, 0.98, -6.66, 29.5, 1.04, -6.12, '#e0c9a0', p);
    b.box(22.2, 0.08, -6.1, 23.7, 0.9, -5.45, '#2b2c2f', { pick: 14 });
    b.floor(22.28, -6.03, 23.62, -5.52, 0.905, '#ffffff', { tex: 'atlas', uv: A.atlas.uv('grill_coals'), emis: 1, pick: 14 });
    for (let i = 0; i < 6; i++) {
      const x = 22.38 + i * 0.22;
      b.box(x, 0.95, -6.12, x + 0.012, 0.962, -5.42, '#b9bec4', { pick: 14 });
      for (let k = 0; k < 4; k++) b.box(x - 0.03, 0.935, -6.0 + k * 0.12, x + 0.045, 0.99, -5.93 + k * 0.12, k % 2 ? '#7b3418' : '#9a4a22', { pick: 14 });
    }
    P.board(A, 'menu_grill', 27.8, 2.2, -9.37, 0, 1.3, '#1d0905', { indoor: true });
    A.solid(22.2, -6.2, 23.7, -5.45, 0.95);
    A.solid(21.5, -6.66, 29.5, -6.12, 1.05);
    A.lamp(22.9, 1.45, -5.6, 3.4, '#ff8433', false, 'grill');
    A.use('grill', 22.1, 0, -6.8, 27.5, 1.7, -5.4, 14);
  }

  S.north = (A) => {
    const b = A.b;
    P.building(A, -45, -36, 1, { floors: 3, color: '#bfa57e', ground: 'door' });
    P.building(A, -36, -30, 1, { floors: 4, color: '#d9b48c', ground: 'shutter', sign: 'sign_bakery' });
    clinic(A);
    P.building(A, -20, -19, 1, { floors: 3, color: '#8f7c66' });
    parts(A);
    P.building(A, -11, -6, 1, { floors: 3, color: '#ffffff', tex: 'brick', ground: 'shutter', sign: 'sign_barber', shutterColor: '#9fb4c9' });
    b.box(6, 0.08, -9, 7.5, 6.1, -6, '#c4ad8c', { tex: 'plaster', scale: 3 });
    A.solid(6, -12, 7.5, -6, 3);
    P.board(A, 'ad_wall', 6.75, 1.75, -5.97, 0, 1.36);
    P.board(A, 'sign_street', 6.75, 2.75, -5.95, 0, 1.2, '#102c5c');
    foolCart(A);
    b.box(12.5, 0.08, -12, 13, 7.4, -6, '#b3997a', { tex: 'plaster', scale: 3 });
    A.solid(12.5, -12, 13, -6, 3);
    koshary(A);
    P.building(A, 20, 21, 1, { floors: 4, color: '#a68f76' });
    grill(A);
    P.building(A, 30, 36, 1, { floors: 4, color: '#93a7bb', ground: 'shutter', sign: 'sign_closed_shop' });
    P.building(A, 36, 45, 1, { floors: 2, color: '#d8ba8c', ground: 'door' });
  };

  G.Street = S;
})(typeof globalThis !== 'undefined' ? globalThis : window);
