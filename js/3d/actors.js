/* الشخصيات: الزباين وهما داخلين وقاعدين وماشيين، زباين الورشة، الموظف، وأهل الحتة. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const M = G.M;
  const PI = Math.PI;

  const NPCS = [
    { id: 'rida', name: 'عم رضا', face: '👨', x: -15, z: -8.4, yaw: 0, hours: [10, 23], kind: 'parts', look: { shirt: '#38577a', vest: '#1f2f45' } },
    { id: 'doctor', name: 'الدكتورة سامية', face: '👩', x: -25, z: -9.95, yaw: 0, pose: 'sit', hours: [10, 22], kind: 'clinic', look: { hijab: '#2a487b', shirt: '#f1f4f6', sleeves: '#f1f4f6' } },
    { id: 'sobhi', name: 'عم صبحي', face: '🧔', x: 10, z: -5.8, yaw: 0, pose: 'cook', hours: [6, 25.5], kind: 'fool', look: { galabeya: '#8ea6b6', cap: '#e8e3d8', apron: '#f2eee1' } },
    { id: 'koshary', name: 'عم فوزي بتاع الكشري', face: '👨', x: 16.5, z: -7.15, yaw: 0, pose: 'cook', hours: [11, 25], kind: 'koshary', look: { shirt: '#ffffff', apron: '#b3261e', cap: '#ffffff' } },
    { id: 'ragab', name: 'المعلّم رجب', face: '🧔', x: 22.95, z: -6.5, yaw: 0, pose: 'cook', hours: [13, 26], kind: 'grill', look: { shirt: '#3a3f45', apron: '#1f2125' } },
    { id: 'friend1', name: 'حسام', face: '👨', x: 0.3, z: 7.6, yaw: PI / 2, pose: 'tea', hours: [17, 27], kind: 'ahwa_table' },
    { id: 'friend2', name: 'عبدو', face: '🧔', x: 1.7, z: 7.6, yaw: -PI / 2, pose: 'tea', hours: [17, 27], kind: 'ahwa_table' },
    { id: 'friend3', name: 'تيتو', face: '👨', x: 1, z: 8.32, yaw: PI, pose: 'tea', hours: [20, 26], kind: 'ahwa_table' },
    { id: 'ahwagy', name: 'عم حنفي', face: '👨', x: 6, z: 9.85, yaw: PI, hours: [7, 27], kind: 'ahwa_counter', look: { shirt: '#e8e3d8', vest: '#5a3a22' } },
    { id: 'mom', name: 'أمك', face: '👵', x: -11.15, z: 12.45, yaw: 0, pose: 'cook', hours: [7, 23.5], kind: 'family', look: { female: true, hijab: '#7a334f', galabeya: '#574a78', hair: '#555050', height: 0.93, beard: false } },
    { id: 'sabir', name: 'عم صابر', face: '👴', x: -22.6, z: 5.42, yaw: PI, pose: 'sit', hours: [6, 22], kind: 'talk',
      lines: ['أيام ما كنت ماسك المحل كانت الساعة بجنيه ونص!', 'خلّي بالك من الأجهزة، التراب عدوّها الأول.', 'الزبون المحترم زي الدهب، حافظ عليه.', 'متنساش تدفع الإيجار في ميعاده يا ابني.', 'صلّح الحاجة صح من أول مرة، السمعة غالية.'] },
    { id: 'abuali', name: 'أبو علي', face: '👨', x: 14.25, z: 5.1, yaw: PI, hours: [7, 26], kind: 'talk', look: { shirt: '#2c8757' },
      lines: ['عايز كارت شحن؟ نص زباينك بيشحنوا من هنا.', 'الحاجة الساقعة غليت تاني يا معلّم.', 'الدنيا زحمة النهارده، ربنا يرزقنا ويرزقك.'] }
  ];
  G.NPCS = NPCS;

  /* لون النور اللي طالع من كل شاشة (قيم خطية) */
  const GLOW = {
    screen_harb: [1.1, 0.55, 0.2], screen_asateer: [0.55, 0.3, 1.2], screen_maka3b: [0.4, 1.0, 0.35], screen_mamalek: [1.1, 0.8, 0.3],
    screen_kora: [0.3, 1.0, 0.35], screen_qabda: [1.2, 0.28, 0.2], screen_jazira: [0.3, 0.75, 1.1], screen_sibaq: [1.15, 0.65, 0.22],
    screen_madina: [1.0, 0.32, 0.85], screen_zilal: [0.35, 0.5, 1.2], screen_idle: [0.25, 0.5, 1.1], screen_console: [0.55, 0.35, 1.2], screen_broken: [0.1, 0.25, 1.1]
  };

  const openAt = (hours, h) => (h >= hours[0] && h < hours[1]) || h + 24 < hours[1];
  const turn = (yaw, to, k) => yaw + G.angleDiff(yaw, to) * Math.min(1, k);
  const inside = (a) => a.z < -6.1;

  G.createActors = (world, atlas) => {
    const People = G.People;
    const customers = new Map();
    const clients = new Map();
    const npcs = NPCS.map((n) => Object.assign({ cur: n.yaw, look3: People.look(n.name, n.face, n.look), phase: 0 }, n));
    let employee = null;
    let time = 0;

    /* من برّه لحد جوه الباب (ولو الشتر مقفول من الباب الصغير) */
    const doorway = (open) => (open ? [[0, -5.25], [0, -6.9]] : [[-1.65, -5.4], [-1.65, -6.8]]);

    function stationOf(s, deviceId) {
      const d = s.devices.find((x) => x.id === deviceId);
      const slot = d && world.stations.get(d.id);
      return slot ? { d, slot, st: G.Shop.station(slot, d) } : null;
    }

    function pathIn(a, open) {
      const p = [];
      if (!inside(a)) {
        if (Math.abs(a.x) > 2.6) p.push([Math.sign(a.x) * 2, -4.8]);
        p.push(...doorway(open));
      }
      return p;
    }
    function pathOut(a, s) {
      const p = [];
      if (a.slot) {
        const way = G.Shop.pathTo(a.slot, a.st);
        const upto = a.mode === 'seated' ? way.length : G.clamp(way.length + 1 - a.path.length, 0, way.length);
        for (let i = upto - 1; i >= 0; i--) p.push(way[i]);
      }
      const side = a.side || 1;
      if (inside(a)) p.push(...doorway(s.shop.open).reverse());
      p.push([side * 2.2, -4.7], [side * 9, -4.45], [side * 17, -4.4]);
      return p;
    }

    function walk(a, dt, speed) {
      if (!a.path.length) { a.moving = false; return true; }
      const [tx, tz] = a.path[0];
      const dx = tx - a.x, dz = tz - a.z;
      const d = Math.hypot(dx, dz);
      const step = speed * dt;
      a.moving = step > 0;
      if (d <= step || d < 0.001) {
        a.x = tx; a.z = tz;
        a.path.shift();
        return !a.path.length;
      }
      a.x += (dx / d) * step;
      a.z += (dz / d) * step;
      a.yaw = turn(a.yaw, Math.atan2(dx, dz), dt * 12 * Math.max(1, speed / 1.3));
      a.phase += step * 4.3;
      return false;
    }

    function newActor(id, name, face, extra) {
      const side = G.hashStr(id) % 2 ? 1 : -1;
      return Object.assign({ id, side, x: side * 8.4, z: -4.55, yaw: -side * PI / 2, path: [], mode: 'new', phase: 0, target: null, look: People.look(name, face, extra) }, null);
    }

    function syncCustomers(s, followId) {
      const seen = new Set();
      let q = 0;
      for (const c of s.customers.list) {
        seen.add(c.id);
        let a = customers.get(c.id);
        if (!a) {
          a = newActor(c.id, c.name, c.face, c.type === 'school' ? { height: 0.82, shirt: '#e9edf3', pants: '#28406b' } : null);
          customers.set(c.id, a);
        }
        if (c.state === 'play') {
          const T = stationOf(s, c.deviceId);
          if (!T) continue;
          const key = 'seat:' + c.deviceId + ':' + T.slot.key + ':' + T.st.x + ':' + T.st.z;
          if (a.target !== key) {
            const way = G.Shop.pathTo(T.slot, T.st);
            const aisle = way[way.length - 1];
            const close = a.mode === 'follow' && inside(a) && Math.hypot(aisle[0] - a.x, aisle[1] - a.z) < 3.5;
            const out = a.slot && a.slot.key !== T.slot.key && inside(a) ? pathOut(a, s).filter((p) => p[1] < -7) : [];
            a.path = close ? [aisle, [T.st.x, T.st.z]] : out.concat(pathIn(a, s.shop.open), way, [[T.st.x, T.st.z]]);
            a.target = key; a.mode = 'toSeat'; a.slot = T.slot; a.st = T.st;
          }
        } else if (c.id === followId) {
          if (a.mode !== 'follow') { a.mode = 'follow'; a.target = 'follow'; a.path = []; a.slot = null; }
        } else {
          const spot = G.Shop.queue[q % G.Shop.queue.length];
          q++;
          const key = 'q' + spot.join(',');
          if (a.target !== key) {
            const p = spot[1] < -6.2 ? pathIn(a, s.shop.open) : [];
            a.path = p.concat([spot]);
            a.target = key; a.mode = 'toQueue'; a.slot = null;
          }
        }
      }
      for (const a of customers.values()) {
        if (!seen.has(a.id) && a.mode !== 'leaving') {
          a.path = pathOut(a, s);
          a.mode = 'leaving'; a.target = 'out'; a.slot = null;
        }
      }
    }

    function clientList(s) {
      const W = s.workshop;
      return W.jobs.filter((j) => !j.deviceId && (j.status === 'new' || j.status === 'ready'))
        .map((j) => ({ key: j.id + j.status, name: j.client, type: 'job', ref: j.id, box: j.status === 'new', status: j.status }))
        .concat(W.orders.filter((o) => o.status === 'new').map((o) => ({ key: o.id, name: o.client, type: 'order', ref: o.id, box: false, status: 'new' })))
        .slice(0, G.Shop.clientSpots.length);
    }

    function syncClients(s) {
      const seen = new Set();
      clientList(s).forEach((c, i) => {
        seen.add(c.key);
        let a = clients.get(c.key);
        if (!a) {
          const female = /^(مدام|أم |تانت|الدكتورة|صيدلية)/.test(c.name);
          a = newActor(c.key, c.name, female ? '👩' : '👨', female ? { female: true } : null);
          clients.set(c.key, a);
        }
        Object.assign(a, { name: c.name, type: c.type, ref: c.ref, box: c.box, status: c.status });
        const spot = G.Shop.clientSpots[i];
        const key = 'c' + i;
        if (a.target !== key) {
          a.path = pathIn(a, s.shop.open).concat([[spot.x, spot.z]]);
          a.target = key; a.mode = 'toQueue';
        }
      });
      for (const a of clients.values()) {
        if (!seen.has(a.key || a.id) && a.mode !== 'leaving') {
          a.path = pathOut(a, s);
          a.mode = 'leaving'; a.target = 'out';
        }
      }
    }

    const A = {
      lights: [],
      debug: null,
      customers, clients, npcs,
      get employee() { return employee; },
      get(id) { return customers.get(id); },
      clear() { customers.clear(); clients.clear(); employee = null; },

      /* حط كل واحد في مكانه على طول (بعد تعدية الوقت أو فتح حفظ) */
      snap(s) {
        A.clear();
        world.update(s);
        syncCustomers(s, null);
        syncClients(s);
        for (const a of [...customers.values(), ...clients.values()]) {
          const last = a.path[a.path.length - 1];
          if (last) { a.x = last[0]; a.z = last[1]; a.path = []; }
        }
        A.update(s, 0.001, { rate: 0 });
      },

      /* ctx: {rate, followId, player} */
      update(s, dt, ctx) {
        time += dt;
        syncCustomers(s, ctx.followId);
        syncClients(s);
        const speed = 1.3 * (ctx.rate || 0);
        for (const [id, a] of customers) {
          if (a.mode === 'follow') {
            const p = ctx.player;
            const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz);
            a.moving = d > 1.35;
            if (a.moving) {
              const step = Math.min(d - 1.3, 3.2 * dt);
              a.x += (dx / d) * step; a.z += (dz / d) * step; a.phase += step * 4.3;
            }
            a.yaw = turn(a.yaw, Math.atan2(dx, dz), dt * 9);
            continue;
          }
          const done = walk(a, dt, a.mode === 'leaving' ? Math.max(speed, ctx.rate ? 1.3 : 0) : speed);
          if (done && a.mode === 'toSeat') a.mode = 'seated';
          if (a.mode === 'seated') { a.yaw = turn(a.yaw, a.st.yaw, 1); a.x = a.st.x; a.z = a.st.z; }
          if (done && a.mode === 'toQueue') a.mode = 'queue';
          if (a.mode === 'queue') a.yaw = turn(a.yaw, inside(a) ? Math.atan2(4.3 - a.x, -8.2 - a.z) + a.side * 0.25 : PI, dt * 3);
          if (done && a.mode === 'leaving') customers.delete(id);
        }
        for (const [id, a] of clients) {
          const done = walk(a, dt, speed);
          if (done && a.mode === 'toQueue') a.mode = 'queue';
          if (a.mode === 'queue') a.yaw = turn(a.yaw, PI, dt * 6);
          if (done && a.mode === 'leaving') clients.delete(id);
        }
        const e = s.staff.employee;
        if (e && CS.Life.employeeOnDuty(s)) {
          if (!employee || employee.id !== e.id) employee = { id: e.id, name: e.name, look: People.look(e.name, e.face, { vest: '#b8342a' }) };
        } else employee = null;
        const h = CS.Cal.tod(s.time.minute) / 60;
        for (const n of npcs) {
          n.on = openAt(n.hours, h);
          if (!n.on || !ctx.player) continue;
          const dx = ctx.player.x - n.x, dz = ctx.player.z - n.z;
          const near = Math.hypot(dx, dz) < 3.2;
          if (!n.pose || n.pose === 'cook') {
            n.near = near;
            n.cur = turn(n.cur, near ? Math.atan2(dx, dz) : n.yaw, dt * 5);
          } else {
            n.head = turn(n.head || 0, near ? G.clamp(G.angleDiff(n.yaw, Math.atan2(dx, dz)), -1, 1) : 0, dt * 5);
          }
        }
      },

      draw(r, s, ctx) {
        const open = s.shop.open;
        A.lights.length = 0;
        s.devices.forEach((d, i) => {
          const T = stationOf(s, d.id);
          if (!T) return;
          const c = d.seat && s.customers.list.find((x) => x.id === d.seat);
          const a = c && customers.get(c.id);
          const seated = !!(a && a.mode === 'seated');
          const on = world.shopLit && (open || ctx.workOn === d.id);
          let key = 'screen_off';
          if (on) key = d.fault ? 'screen_broken' : seated ? 'screen_' + c.game : d.kind === 'console' ? 'screen_console' : 'screen_idle';
          const cat = CS.Devices.category(d);
          /* خلفيات الشاشات وستايل الكيسة من خامات الأجهزة (الحقيقية لو موجودة وإلا المرسومة) */
          const DA = CS.DevArt && CS.DevArt.ready ? CS.DevArt : null;
          const pcLike = d.kind !== 'console';
          let rect = atlas.rect(key), dev = false, glow = GLOW[key] || GLOW.screen_idle;
          if (on && DA && pcLike && !d.fault) {
            const k2 = seated ? DA.game(c.game) : DA.wall(d.id);
            if (k2) { rect = DA.rect(k2); dev = true; glow = DA.glow(k2) || glow; }
          }
          const style = DA && pcLike && (cat === 'gaming' || cat === 'ultra') ? DA.caseStyle(d, cat) : null;
          G.drawStation(r, d, T.st, { pick: 100 + i, rect, dev, style, on, taken: seated, category: cat });
          if (on) {
            /* نور الشاشة على اللي قدامها */
            const tv = d.kind === 'console';
            const [x, z] = G.Shop.toWorld(T.st, 0, tv ? 1.4 : 0.62);
            A.lights.push({ x, y: tv ? 1.0 : 1.12, z, r: tv ? 2.4 : 1.7, indoor: true, color: glow });
            /* نور مراوح الكيسة على المكتب */
            if (style) {
              const [cx, cz] = G.Shop.toWorld(T.st, -0.46, 0.5);
              A.lights.push({ x: cx, y: 0.98, z: cz, r: 1.15, indoor: true, color: style.glow.map((v) => v * 0.55) });
            }
          }
        });
        if (A.debug) for (const d of A.debug) People.draw(r, d);
        let idx = 0;
        for (const a of customers.values()) {
          const seated = a.mode === 'seated';
          const c = s.customers.list.find((x) => x.id === a.id);
          const d = seated && c && s.devices.find((x) => x.id === c.deviceId);
          const pose = seated ? (d && d.kind === 'console' ? 'sit' : 'type') : a.moving ? 'walk' : 'stand';
          People.draw(r, { x: a.x, y: 0.08, z: a.z, yaw: a.yaw, pose, phase: a.phase, look: a.look, indoor: inside(a), pick: c ? 300 + idx : 0, t: time + idx });
          if (!seated) People.shadow(r, a.x, 0.08, a.z);
          a.pick = c ? 300 + idx : 0;
          idx++;
        }
        let ci = 0;
        for (const a of clients.values()) {
          const carry = a.box;
          const pick = a.mode === 'leaving' ? 0 : 500 + ci;
          a.pick = pick;
          People.draw(r, { x: a.x, y: 0.08, z: a.z, yaw: a.yaw, pose: carry ? 'carry' : a.moving ? 'walk' : 'stand', moving: a.moving, phase: a.phase, look: a.look, indoor: inside(a), pick, t: time + ci * 2 });
          if (carry) {
            const m = M.place(M.create(), a.x, 0.08, a.z, a.yaw);
            M.move(m, 0, 0.98 * a.look.height, 0.42);
            M.size(m, 0.22, 0.44, 0.4);
            r.add('cube', m, '#23262d', { indoor: inside(a), pick });
          }
          People.shadow(r, a.x, 0.08, a.z);
          ci++;
        }
        if (employee) {
          const p = G.Shop.employeeSpot;
          People.draw(r, { x: p.x, y: 0.08, z: p.z, yaw: p.yaw, pose: 'stand', look: employee.look, indoor: true, pick: 598, t: time });
          People.shadow(r, p.x, 0.08, p.z);
        }
        npcs.forEach((n, i) => {
          if (!n.on) return;
          const pose = n.pose === 'cook' && n.near ? 'stand' : n.pose || 'stand';
          const indoor = n.z < -6 || n.z > 6;
          People.draw(r, { x: n.x, y: 0.08, z: n.z, yaw: n.cur, head: n.head, pose, look: n.look3, indoor, pick: 600 + i, t: time + i * 1.7 });
          if (pose !== 'sit' && pose !== 'tea') People.shadow(r, n.x, 0.08, n.z);
        });
        /* علامة فوق الأجهزة اللي تنفع للزبون اللي ماشي وراك */
        const follow = ctx.followId && s.customers.list.find((x) => x.id === ctx.followId);
        if (follow) {
          for (const d of s.devices) {
            const T = stationOf(s, d.id);
            if (!T || d.seat || d.fault || !CS.Devices.canRun(s, d, follow.game)) continue;
            const [x, z] = G.Shop.toWorld(T.st, 0, d.kind === 'console' ? 1.6 : 0.8);
            const m = M.place(M.create(), x, 2.05 + Math.sin(time * 5) * 0.08, z, time * 2);
            M.rotX(m, PI);
            M.size(m, 0.26, 0.34, 0.26);
            r.add('cone', m, '#3dff7e', { emis: 1, indoor: true });
          }
        }
      },

      /* صناديق التفاعل مع الناس (بتتغير كل لحظة) */
      interact(s) {
        const out = [];
        const box = (x, z, pick, kind, data, y1) => out.push({ kind, pick, data, x0: x - 0.3, x1: x + 0.3, z0: z - 0.3, z1: z + 0.3, y0: 0.1, y1: y1 || 1.9, person: true });
        for (const a of customers.values()) if (a.pick && a.mode !== 'leaving' && a.mode !== 'follow') box(a.x, a.z, a.pick, 'customer', a.id, a.mode === 'seated' ? 1.45 : 1.9);
        for (const a of clients.values()) if (a.pick) box(a.x, a.z, a.pick, 'client', { type: a.type, id: a.ref });
        if (employee) box(G.Shop.employeeSpot.x, G.Shop.employeeSpot.z, 598, 'employee', employee.id);
        npcs.forEach((n, i) => { if (n.on) box(n.x, n.z, 600 + i, n.kind, n.id, n.pose === 'sit' || n.pose === 'tea' ? 1.5 : 1.9); });
        return out;
      }
    };
    return A;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
