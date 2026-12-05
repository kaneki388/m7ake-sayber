/* الحركة اللي حواليك: ناس معدية، عربيات وتوك توك، قطط، مطر، فوانيس رمضان، زبالة المحل ومراوحه، واللي في إيدك. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const M = G.M;
  const PI = Math.PI;

  const LITTER = [[-1.5, -7.8], [1.2, -9.4], [-2.9, -10.7], [2.2, -11.6], [0.5, -7.0], [-0.8, -12.5], [1.6, -13.4], [-3.3, -8.6], [2.6, -10.3], [0.2, -10.6]];
  const VEHICLES = {
    taxi: { len: 4.0, w: 1.7 }, microbus: { len: 4.7, w: 1.85 }, tuktuk: { len: 2.5, w: 1.3 }, bike: { len: 1.9, w: 0.7 }
  };

  G.createAmbient = (atlas) => {
    const base = M.create(), mat = M.create();
    let R = null, opt = null;
    function put(shape, color, x, y, z, w, h, d, extra) {
      M.copy(mat, base);
      M.move(mat, x, y, z);
      M.size(mat, w, h, d);
      R.add(shape, mat, color, extra ? Object.assign({}, opt, extra) : opt);
    }
    let time = 0, spawnIn = 2, honkAt = 0, n = 0;
    const rand = () => G.noise(977, n++);
    const peds = Array.from({ length: 8 }, (_, i) => {
      const dir = i % 2 ? 1 : -1;
      return { x: -28 + i * 8, z: i % 4 < 2 ? -4.4 : 4.0, dir, speed: 0.8 + rand() * 0.6, phase: rand() * 6, look: null, i };
    });
    const newLook = (p) => {
      const female = rand() < 0.3;
      p.look = G.People.look('ماشي' + Math.floor(rand() * 9999), female ? '👩' : '👨', rand() < 0.18 ? { height: 0.78 } : rand() < 0.1 ? { galabeya: '#b9b2a0' } : null);
    };
    peds.forEach(newLook);
    const cats = [{ x: 20.5, z: -5.2, tx: 20.5, tz: -5.2, wait: 2, yaw: 0, color: '#c8843c', hx: 20.8, hz: -5.1 }, { x: 11.2, z: 5.2, tx: 11.2, tz: 5.2, wait: 5, yaw: 2, color: '#8d8c8a', hx: 10.6, hz: 5.2 }];
    const cars = [];

    const hourCount = (h) => (h < 1 ? 3 : h < 6 ? 1 : h < 9 ? 3 : h < 14 ? 5 : h < 23 ? 7 : 4);

    const B = {
      onHonk: null,
      reset() { cars.length = 0; spawnIn = 2; },

      /* ctx: {rate, player, hour} */
      update(dt, ctx) {
        if (!ctx.rate) return;
        time += dt;
        const p = ctx.player;
        const active = hourCount(ctx.hour);
        for (const w of peds) {
          w.on = w.i < active;
          if (!w.on) continue;
          const ahead = p ? (p.x - w.x) * w.dir : 9;
          w.stop = p && ahead > 0 && ahead < 0.9 && Math.abs(p.z - w.z) < 0.55;
          if (!w.stop) { w.x += w.dir * w.speed * dt; w.phase += w.speed * dt * 4.2; }
          if (Math.abs(w.x) > 32) { w.x = -w.dir * 32; newLook(w); }
        }
        spawnIn -= dt;
        if (spawnIn <= 0) {
          const night = ctx.hour < 6 || ctx.hour >= 24;
          spawnIn = (night ? 14 : 4.5) + rand() * (night ? 20 : 9);
          const r = rand();
          const type = r < 0.34 ? 'taxi' : r < 0.62 ? 'tuktuk' : r < 0.78 ? 'microbus' : 'bike';
          const dir = rand() < 0.5 ? 1 : -1;
          if (!cars.some((c) => c.dir === dir && Math.abs(c.x + dir * 40) < 9)) {
            cars.push({ type, dir, x: -dir * 40, z: dir > 0 ? 1.75 : -1.75, v: 6, max: type === 'tuktuk' ? 4.6 : type === 'bike' ? 7.5 : 6.4, color: ['#e8e8e4', '#b9382e', '#2f5f9a', '#222428'][Math.floor(rand() * 4)] });
          }
        }
        for (let i = cars.length - 1; i >= 0; i--) {
          const c = cars[i];
          const half = VEHICLES[c.type].len / 2;
          let want = c.max;
          if (p && Math.abs(p.z - c.z) < 1.35) {
            const gap = (p.x - c.x) * c.dir - half;
            if (gap > -0.3 && gap < 4.5) {
              want = gap < 1.3 ? 0 : c.max * ((gap - 1.3) / 3.2);
              if (time > honkAt && gap < 3.5) { honkAt = time + 3; if (B.onHonk) B.onHonk(); }
            }
          }
          for (const o of cars) {
            if (o === c || o.dir !== c.dir) continue;
            const gap = (o.x - c.x) * c.dir - half - VEHICLES[o.type].len / 2;
            if (gap > -1 && gap < 3) want = Math.min(want, Math.max(0, gap - 0.8) * 2);
          }
          c.v += G.clamp(want - c.v, -14 * dt, 4 * dt);
          c.x += c.dir * c.v * dt;
          if (c.x * c.dir > 42) cars.splice(i, 1);
        }
        for (const c of cats) {
          const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
          if (d > 0.05) {
            c.x += (dx / d) * 0.5 * dt; c.z += (dz / d) * 0.5 * dt; c.yaw = Math.atan2(dx, dz); c.moving = true;
          } else {
            c.moving = false;
            c.wait -= dt;
            if (c.wait <= 0) { c.wait = 3 + rand() * 9; c.tx = c.hx + (rand() - 0.5) * 1.6; c.tz = c.hz + (rand() - 0.5) * 0.5; }
          }
        }
      },

      colliders() {
        return cars.map((c) => {
          const v = VEHICLES[c.type];
          return { x0: c.x - v.len / 2, x1: c.x + v.len / 2, z0: c.z - v.w / 2, z1: c.z + v.w / 2, h: 1.5, car: true };
        });
      },

      litterCount(s) { return Math.min(LITTER.length, Math.floor((100 - s.shop.cleanliness) / 8)); },
      interact(s) {
        return LITTER.slice(0, B.litterCount(s)).map(([x, z], i) => ({ kind: 'litter', pick: 700 + i, data: i, x0: x - 0.32, x1: x + 0.32, z0: z - 0.32, z1: z + 0.32, y0: 0, y1: 0.45 }));
      },

      draw(r, s, env, world) {
        R = r;
        const h = CS.Cal.tod(s.time.minute) / 60;
        const night = env.night > 0.45;
        for (const w of peds) {
          if (!w.on) continue;
          G.People.draw(r, { x: w.x, y: 0.08, z: w.z, yaw: w.dir * PI / 2, pose: w.stop ? 'stand' : 'walk', phase: w.phase, look: w.look, t: time + w.i });
          G.People.shadow(r, w.x, 0.08, w.z);
        }
        for (const c of cars) {
          M.place(base, c.x, 0, c.z, c.dir * PI / 2);
          opt = {};
          vehicle(c, night);
          M.place(mat, c.x, 0.015, c.z, 0);
          M.size(mat, VEHICLES[c.type].len * 1.25, 1, VEHICLES[c.type].w * 1.3);
          r.shadow(mat, 0.5);
        }
        for (const c of cats) {
          M.place(base, c.x, 0.08, c.z, c.yaw);
          opt = { indoor: false };
          put('cube', c.color, 0, 0.2, 0, 0.14, 0.14, 0.34);
          put('ball', c.color, 0, 0.31, 0.2, 0.15, 0.14, 0.14);
          for (const sx of [-0.045, 0.045]) put('cone', c.color, sx, 0.4, 0.2, 0.05, 0.07, 0.04);
          put('cube', c.color, 0, 0.33, -0.19, 0.035, 0.24, 0.035);
          const step = c.moving ? Math.sin(time * 9) * 0.04 : 0;
          for (const [sx, sz, k] of [[-0.05, 0.12, 1], [0.05, 0.12, -1], [-0.05, -0.12, -1], [0.05, -0.12, 1]]) put('cube', c.color, sx, 0.07, sz + step * k, 0.04, 0.14, 0.04);
        }
        drawShop(r, s, world);
        if (env.kind === 'rain') rain(r);
        if (CS.Cal.isRamadan(CS.Cal.day(s.time.minute))) lanterns(r);
        if (G.openAt('grill', h)) {
          opt = {};
          for (let i = 0; i < 5; i++) {
            const k = (time * 0.35 + i / 5) % 1;
            M.place(base, 22.9 + Math.sin(i * 2.3 + time) * 0.18 + k * 0.3, 1.1 + k * 1.5, -5.75, 0);
            put('ball', '#cfcac4', 0, 0, 0, 0.05 + k * 0.09, 0.05 + k * 0.08, 0.05 + k * 0.09);
          }
        }
      },

      /* اللي ماسكه في إيدك (قدام الكاميرا) */
      held(r, cam, kind, indoor) {
        const b = G.basis(cam.yaw, cam.pitch);
        const m = M.create();
        const at = (x, y, z) => {
          m.set([b.r[0], b.r[1], b.r[2], 0, b.u[0], b.u[1], b.u[2], 0, -b.f[0], -b.f[1], -b.f[2], 0,
            cam.eye[0] + b.r[0] * x + b.u[0] * y - b.f[0] * z, cam.eye[1] + b.r[1] * x + b.u[1] * y - b.f[1] * z, cam.eye[2] + b.r[2] * x + b.u[2] * y - b.f[2] * z, 1]);
          return m;
        };
        const item = (shape, color, x, y, z, w, hh, d, rx, rz) => {
          at(x, y, z);
          if (rz) M.rotZ(m, rz);
          if (rx) M.rotX(m, rx);
          M.size(m, w, hh, d);
          r.held(shape, m, color, { indoor });
        };
        const sway = Math.sin(time * 6);
        if (kind === 'broom') {
          item('cyl', '#a9763f', 0.2 + sway * 0.12, -0.42, -0.75, 0.035, 1.0, 0.035, 0.75, -0.2);
          item('cube', '#d8b04a', 0.09 + sway * 0.2, -0.72, -1.15, 0.34, 0.12, 0.14, 0.3);
        } else if (kind === 'tool') {
          const k = Math.sin(time * 8) * 0.03;
          item('cyl', '#c9332a', 0.2 + k, -0.21, -0.5, 0.045, 0.12, 0.045, -1.0, 0.4);
          item('cyl', '#c9ced4', 0.15 + k, -0.17, -0.6, 0.012, 0.14, 0.012, -1.0, 0.4);
          item('ball', '#c68a5e', 0.22 + k, -0.25, -0.47, 0.09, 0.08, 0.1);
        } else if (kind === 'cup' || kind === 'can') {
          const lift = Math.max(0, Math.sin(time * 1.6)) * 0.09;
          if (kind === 'cup') {
            item('cyl', '#a8491c', 0.2, -0.25 + lift, -0.62, 0.052, 0.074, 0.052);
            item('cyl', '#e9d3b8', 0.2, -0.205 + lift, -0.62, 0.055, 0.014, 0.055);
          } else item('cyl', '#2fd05a', 0.2, -0.24 + lift, -0.62, 0.052, 0.105, 0.052);
          item('ball', '#c68a5e', 0.232, -0.282 + lift, -0.6, 0.06, 0.054, 0.07);
        } else if (kind === 'food') {
          const lift = Math.max(0, Math.sin(time * 2.4)) * 0.07;
          item('ball', '#d9a557', 0.15, -0.26 + lift, -0.62, 0.145, 0.07, 0.1);
          item('cube', '#4d8b32', 0.15, -0.234 + lift, -0.62, 0.11, 0.013, 0.075);
          item('ball', '#c68a5e', 0.2, -0.292 + lift, -0.59, 0.065, 0.058, 0.075);
        }
      }
    };

    function vehicle(c, night) {
      const wheel = (x, z, d) => {
        put('ball', '#17181a', x, d / 2, z, 0.2, d, d);
        put('ball', '#a9b0b6', x + Math.sign(x) * 0.07, d / 2, z, 0.09, d * 0.42, d * 0.42);
      };
      const lamps = (hw, front, rear, y) => {
        for (const x of [-hw, hw]) {
          put('cube', '#fff4cc', x, y, front, 0.2, 0.12, 0.04, { emis: night ? 1 : 0 });
          put('cube', '#d8231c', x, y, rear, 0.16, 0.1, 0.04, { emis: night ? 1 : 0 });
        }
      };
      if (c.type === 'taxi') {
        put('cube', '#eceae2', 0, 0.62, 0, 1.68, 0.56, 3.95);
        put('cube', '#2a3948', 0, 1.14, -0.2, 1.54, 0.48, 2.1);
        put('cube', '#eceae2', 0, 1.42, -0.22, 1.6, 0.1, 1.85);
        for (const z of [-0.2, -1.24, 0.84]) put('cube', '#eceae2', 0, 1.15, z, 1.58, 0.48, 0.07);
        for (let i = 0; i < 12; i++) put('cube', '#16171a', 0, 0.72 + (i % 2) * 0.07, -1.7 + i * 0.3, 1.7, 0.07, 0.15);
        put('cube', '#f6c21c', 0, 1.56, -0.2, 0.5, 0.16, 0.22, { emis: night ? 1 : 0 });
        for (const x of [-0.8, 0.8]) for (const z of [-1.3, 1.3]) wheel(x, z, 0.66);
        lamps(0.62, 1.99, -1.99, 0.66);
      } else if (c.type === 'microbus') {
        put('cube', '#eeeee9', 0, 1.06, 0, 1.82, 1.46, 4.65);
        put('cube', '#26384a', 0, 1.5, -0.15, 1.84, 0.46, 3.5);
        put('cube', '#26384a', 0, 1.45, 2.32, 1.66, 0.55, 0.03);
        put('cube', '#1f5fb0', 0, 0.9, 0, 1.845, 0.18, 4.66);
        for (let i = 0; i < 5; i++) put('cube', '#eeeee9', 0, 1.5, -1.9 + i * 0.85, 1.85, 0.48, 0.08);
        for (const x of [-0.86, 0.86]) for (const z of [-1.55, 1.55]) wheel(x, z, 0.7);
        lamps(0.66, 2.34, -2.34, 0.62);
      } else if (c.type === 'tuktuk') {
        put('cube', '#151618', 0, 0.62, -0.35, 1.26, 0.55, 1.5);
        put('cube', '#e8b616', 0, 0.74, -0.35, 1.28, 0.2, 1.52);
        put('cube', '#e8b616', 0, 0.68, 0.72, 0.62, 0.66, 0.62);
        put('cube', '#151618', 0, 1.82, 0.02, 1.28, 0.09, 2.25);
        for (const x of [-0.6, 0.6]) for (const z of [-1.05, 0.35]) put('cube', '#151618', x, 1.33, z, 0.05, 0.95, 0.05);
        put('cube', '#2c4356', 0, 1.35, 1.0, 0.62, 0.6, 0.025);
        for (const x of [-0.28, 0.28]) put('cube', '#151618', x, 1.4, 1.02, 0.035, 0.9, 0.035);
        for (const x of [-0.56, 0.56]) wheel(x, -0.62, 0.5);
        wheel(0.001, 0.95, 0.5);
        put('cube', '#b43b2f', 0, 1.2, 0.35, 0.42, 0.55, 0.24);
        put('ball', '#b57a50', 0, 1.62, 0.36, 0.24, 0.27, 0.24);
        lamps(0.2, 1.04, -1.11, 0.72);
      } else {
        wheel(0.001, 0.68, 0.58);
        wheel(0.001, -0.68, 0.58);
        put('cube', c.color, 0, 0.55, 0, 0.2, 0.24, 1.1);
        put('cube', '#151618', 0, 0.72, -0.22, 0.24, 0.1, 0.62);
        put('cube', '#3a3e44', 0, 0.82, 0.55, 0.05, 0.55, 0.05);
        put('cube', '#3a3e44', 0, 1.08, 0.55, 0.55, 0.045, 0.045);
        put('cube', '#31455e', 0, 1.14, -0.1, 0.4, 0.6, 0.26);
        for (const x of [-0.12, 0.12]) put('cube', '#23262c', x, 0.72, 0.18, 0.13, 0.14, 0.55);
        put('ball', '#b57a50', 0, 1.6, 0.02, 0.24, 0.27, 0.24);
        lamps(0.001, 0.97, -0.97, 0.72);
      }
    }

    function drawShop(r, s, world) {
      opt = { indoor: true };
      const lit = world.shopLit;
      for (const [x, z] of G.Shop.lamps(s.shop.level)) {
        M.place(base, x, 3.19, z, 0);
        put('cube', lit ? '#fffbea' : '#cdc8bb', 0, 0, 0, 1.15, 0.05, 0.24, { emis: lit ? 1 : 0 });
      }
      if (!s.shop.upgrades.ac) {
        [[-2, -10.8], [1.9, -12.6], [-2, -16.4], [1.9, -19]].filter((f) => f[1] > world.back + 1.5).forEach(([x, z], i) => {
          M.place(base, x, 2.98, z, lit ? time * 7 + i : i);
          put('cyl', '#6a6f75', 0, 0.14, 0, 0.05, 0.22, 0.05);
          put('cyl', '#e9e4d8', 0, 0, 0, 0.25, 0.1, 0.25);
          put('cube', '#c9b48a', 0, 0, 0, 1.45, 0.015, 0.14);
          put('cube', '#c9b48a', 0, 0, 0, 0.14, 0.015, 1.45);
        });
      }
      if (lit && s.shop.internet.active) {
        for (let i = 0; i < 4; i++) {
          M.place(base, 5.655, 2.255, -8.84 - i * 0.065, 0);
          const on = G.noise(i, Math.floor(time * (3 + i))) > 0.3;
          put('cube', on ? '#39f58a' : '#1d4a2f', 0, 0, 0, 0.012, 0.018, 0.018, { emis: 1 });
        }
      }
      M.place(base, 2.52, 2.5, -5.975, 0);
      M.size(base, 0.5, 0.2, 1);
      r.quad(base, atlas.rect(s.shop.open ? 'open_sign' : 'closed_sign'), null);
      const count = B.litterCount(s);
      LITTER.slice(0, count).forEach(([x, z], i) => {
        opt = { indoor: true, pick: 700 + i };
        M.place(base, x, 0.083, z, i * 1.7);
        if (i % 3 === 0) { put('ball', '#f2f0ea', 0, 0.07, 0, 0.17, 0.13, 0.16); put('cube', '#e7e3da', 0.13, 0.008, 0.08, 0.14, 0.012, 0.1); }
        else if (i % 3 === 1) { put('cube', '#d8321f', 0, 0.045, 0, 0.09, 0.09, 0.17); put('cube', '#7a4a22', 0.02, 0.004, 0.15, 0.22, 0.006, 0.16); }
        else { put('cube', '#f2b51c', 0, 0.03, 0, 0.27, 0.055, 0.2); put('cube', '#c0262d', 0, 0.062, 0, 0.14, 0.012, 0.1); }
      });
    }

    function rain(r) {
      opt = {};
      const cx = B.eyeX || 0, cz = B.eyeZ || 0;
      for (let i = 0; i < 260; i++) {
        const x = cx + (G.noise(i, 1) - 0.5) * 18, z = cz + (G.noise(i, 2) - 0.5) * 18;
        if (z < -5.9 || z > 5.9) continue;
        const y = 7 - ((time * 11 + G.noise(i, 3) * 7) % 7);
        M.place(base, x, y, z, 0);
        put('cube', '#b8cde6', 0, 0, 0, 0.008, 0.3, 0.008, { emis: 1 });
      }
    }

    function lanterns(r) {
      opt = {};
      const cols = ['#ffd13b', '#ff5b4a', '#3fd27a', '#4ab8ff', '#d47bff'];
      for (let k = 0, x = -19.5; x <= 19; x += 7.7, k++) {
        M.place(base, x, 5.0, 0, 0);
        put('cube', '#2a2a2a', 0, 0.22, 0, 0.012, 0.012, 11.8);
        for (let i = 0; i < 7; i++) {
          const z = -4.8 + i * 1.6, sway = Math.sin(time * 1.4 + i + k) * 0.03;
          put('cube', cols[(i + k) % 5], sway, 0, z, 0.2, 0.3, 0.2, { emis: 1 });
          put('cone', '#c79a2b', sway, 0.2, z, 0.26, 0.12, 0.26);
          put('cube', '#c79a2b', sway, -0.17, z, 0.22, 0.04, 0.22);
        }
      }
    }
    return B;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
