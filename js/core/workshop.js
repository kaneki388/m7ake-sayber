/* الورشة: استلام الأجهزة، الفحص والتشخيص، الإصلاح، التسليم، وطلبات التجميع. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const U = CS.U;
  const DATA = CS.DATA;
  const Cal = CS.Cal;

  const W = {};
  const day = (s) => Cal.day(s.time.minute);

  W.level = (s) => Math.min(5, 1 + Math.floor(s.player.xp / 160));
  W.speed = (s) => 1 - (W.level(s) - 1) * 0.1 + (s.player.energy < 25 ? 0.25 : 0) + (s.player.mood < 25 ? 0.15 : 0);
  W.addXp = (s, n) => {
    const before = W.level(s);
    s.player.xp += n;
    if (W.level(s) > before) CS.State.notify(s, '🧠 مستوى الصيانة بقى ' + W.level(s), 'good', 'win');
  };

  W.get = (s, id) => s.workshop.jobs.find((j) => j.id === id);
  W.order = (s, id) => s.workshop.orders.find((o) => o.id === id);

  /* ---------- أجهزة جديدة بتيجي ---------- */
  W.makeJob = (s) => {
    const rig = U.weighted(s, DATA.clientRigs.map((r) => [r, r.w]));
    const faults = Object.entries(DATA.faults).filter(([id, f]) => f.w > 0 && !(id === 'gpu' && !rig.parts.gpu));
    const faultId = U.weighted(s, faults.map(([id, f]) => [id, f.w]));
    const f = DATA.faults[faultId];
    const rigK = rig.id === 'beast' ? 1.5 : rig.id === 'game' ? 1.2 : 1;
    return {
      id: U.nextId(s, 'j'), client: U.pick(s, DATA.clients), rig: rig.id, rigName: rig.name,
      parts: Object.assign({}, rig.parts), deviceId: null,
      faultId, symptom: U.pick(s, f.symptoms), testsDone: {}, status: 'new', attempts: 0,
      created: s.time.minute, deadline: day(s) + U.randInt(s, 2, 3),
      labor: U.round5(U.randRange(s, f.fee[0], f.fee[1]) * rigK),
      cost: 0, usedPart: false, comeback: false, wrong: []
    };
  };

  W.makeOrder = (s) => {
    const type = U.weighted(s, Object.entries(DATA.buildTypes).map(([k, t]) => [k, t.w * (k === 'montage' && s.reputation.score < 3.6 ? 0.2 : 1)]));
    const T = DATA.buildTypes[type];
    const ref = T.ref.reduce((a, id) => a + CS.Econ.partPrice(s, id), 0);
    return {
      id: U.nextId(s, 'o'), client: U.pick(s, DATA.clients), type, ask: U.pick(s, T.asks),
      budget: Math.ceil((ref * U.randRange(s, 1.08, 1.2)) / 500) * 500,
      status: 'new', created: s.time.minute, deadline: day(s) + U.randInt(s, 3, 5)
    };
  };

  W.hourly = (s) => {
    const m = s.time.minute;
    for (const j of s.workshop.jobs.slice()) {
      if (j.status === 'new' && m - j.created > 6 * 60) s.workshop.jobs.splice(s.workshop.jobs.indexOf(j), 1);
    }
    for (const o of s.workshop.orders.slice()) {
      if (o.status === 'new' && m - o.created > 10 * 60) s.workshop.orders.splice(s.workshop.orders.indexOf(o), 1);
    }
    if (!CS.Customers.canServe(s)) return;
    const tod = Cal.tod(m);
    if (tod < 10 * 60 || tod >= 22 * 60) return;
    const rep = 0.45 + s.reputation.score * 0.18;
    const lvl = 1 + (W.level(s) - 1) * 0.08;
    const sign = s.shop.upgrades.sign ? 1.35 : 1;
    const own = s.workshop.jobs.filter((j) => !j.deviceId);
    if (own.length < 4 && own.filter((j) => j.status === 'new').length < 2 && U.chance(s, 0.07 * rep * lvl * sign)) {
      const j = W.makeJob(s);
      s.workshop.jobs.push(j);
      CS.State.notify(s, '🧰 ' + j.client + ' جايبلك جهاز في الورشة', 'info', 'notify');
    }
    if (s.workshop.orders.length < 2 && s.reputation.score >= 2.8 && U.chance(s, 0.028 * rep * sign)) {
      const o = W.makeOrder(s);
      s.workshop.orders.push(o);
      CS.State.notify(s, '🖥️ ' + o.client + ' عايز تجميعة بـ ' + U.money(o.budget), 'info', 'notify');
    }
  };

  W.accept = (s, id) => {
    const j = W.get(s, id) || W.order(s, id);
    if (!j || j.status !== 'new') return { ok: false, msg: 'العرض راح' };
    j.status = 'open';
    return { ok: true };
  };
  W.reject = (s, id) => {
    const a = s.player.activity;
    if (a && (a.data.jobId === id || a.data.orderId === id)) return { ok: false, msg: 'إنت شغال عليه دلوقتي' };
    const j = W.get(s, id);
    if (j) {
      s.workshop.jobs.splice(s.workshop.jobs.indexOf(j), 1);
      if (j.comeback) CS.State.repAdd(s, -0.18);
      else if (j.status !== 'new') CS.State.repAdd(s, -0.04);
      return { ok: true };
    }
    const o = W.order(s, id);
    if (o) {
      s.workshop.orders.splice(s.workshop.orders.indexOf(o), 1);
      if (o.status !== 'new') CS.State.repAdd(s, -0.04);
      return { ok: true };
    }
    return { ok: false, msg: 'مش موجود' };
  };

  /* ---------- الفحص ---------- */
  W.testInfo = (s, testId) => {
    const t = DATA.tests[testId];
    const fast = t.fast && s.shop.tools[t.fast] ? 0.5 : 1;
    const missing = t.tool && !s.shop.tools[t.tool] ? DATA.tools[t.tool].name : null;
    return { name: t.name, icon: t.icon, min: Math.max(2, Math.round(t.min * fast * W.speed(s))), missing };
  };

  W.test = (s, jobId, testId) => {
    const j = W.get(s, jobId);
    if (!j || j.status !== 'open') return { ok: false, msg: 'الجهاز مش على الترابيزة' };
    if (j.testsDone[testId]) return { ok: false, msg: 'عملت الفحص ده خلاص' };
    const info = W.testInfo(s, testId);
    if (info.missing) return { ok: false, msg: 'محتاج ' + info.missing + ' من المتجر' };
    return CS.Life.begin(s, { kind: 'test', label: info.icon + ' ' + info.name, min: info.min, data: { jobId, testId, deviceId: j.deviceId } });
  };

  W.finishTest = (s, data) => {
    const j = W.get(s, data.jobId);
    if (!j) return;
    const f = DATA.faults[j.faultId];
    j.testsDone[data.testId] = f.ev[data.testId] || DATA.normalResults[data.testId];
    W.addXp(s, 3);
    CS.bus.emit('toast', { text: DATA.tests[data.testId].icon + ' ' + j.testsDone[data.testId], tone: 'info' });
    CS.State.tut(s, 'test');
  };

  /* الأعطال المتوافقة مع نتايج الفحص لحد دلوقتي */
  W.suspects = (s, j) => {
    const done = Object.keys(j.testsDone);
    return Object.entries(DATA.faults)
      .filter(([id, f]) => f.w > 0 && !(id === 'gpu' && !j.parts.gpu))
      .filter(([id, f]) => done.every((t) => (f.ev[t] || DATA.normalResults[t]) === j.testsDone[t]) && !j.wrong.includes(id))
      .map(([id]) => id);
  };

  /* ---------- الإصلاح ---------- */
  W.jobDevice = (s, j) => (j.deviceId ? s.devices.find((d) => d.id === j.deviceId) : { kind: 'pc', parts: j.parts });

  W.options = (s, j, faultId) => {
    const dev = W.jobDevice(s, j);
    if (!dev) return [];
    const item = CS.Devices.fixItem(dev, faultId);
    if (!item) return [];
    const out = [];
    if (item.type === 'none') out.push({ key: 'free', label: 'من غير قطع غيار', cost: 0 });
    if (item.type === 'use') {
      const c = DATA.consumables[item.id];
      if (s.inventory.use[item.id] > 0) out.push({ key: 'stockuse', item: item.id, label: c.name + ' من المخزن (' + s.inventory.use[item.id] + ')', cost: 0, value: CS.Econ.usePrice(s, item.id) });
      else out.push({ key: 'buyuse', item: item.id, label: 'اشتري ' + c.name, cost: CS.Econ.usePrice(s, item.id) });
    }
    if (item.type === 'part' && dev.parts) {
      const cat = item.cat;
      const mb = dev.parts.mb ? DATA.partById[dev.parts.mb] : null;
      const fits = (id) => {
        const p = DATA.partById[id];
        if (p.cat !== cat) return false;
        const probs = CS.Devices.compat(Object.assign({}, dev.parts, { [cat]: id }), false);
        return probs.length === 0;
      };
      for (const st of s.inventory.parts) {
        const p = DATA.partById[st.id];
        if (p.cat === cat && fits(st.id) && !out.some((o) => o.key === 'inv' && o.item === st.id)) {
          out.push({ key: 'inv', uid: st.uid, item: st.id, label: p.name + ' من المخزن' + (st.used ? ' (مستعمل)' : ''), cost: 0, value: st.used ? CS.Econ.usedPartPrice(s, st.id) : CS.Econ.partPrice(s, st.id), used: st.used });
        }
      }
      let buy = item.id;
      if (!fits(buy)) {
        const alt = DATA.parts.filter((p) => p.cat === cat && fits(p.id) && (!mb || cat !== 'mb' || p.socket === mb.socket)).sort((a, b) => a.price - b.price)[0];
        buy = alt ? alt.id : null;
      }
      if (buy) {
        const p = DATA.partById[buy];
        out.push({ key: 'new', item: buy, label: p.name + (p.used ? '' : ' جديد'), cost: CS.Econ.partPrice(s, buy), used: !!p.used });
        if (!p.used) out.push({ key: 'used', item: buy, label: p.name + ' استيراد مستعمل', cost: CS.Econ.usedPartPrice(s, buy), used: true });
      }
    }
    return out;
  };

  W.repairMinutes = (s, faultId) => Math.max(3, Math.round(DATA.faults[faultId].fix.min * W.speed(s)));

  W.repair = (s, jobId, faultId, optKey, optUid) => {
    const j = W.get(s, jobId);
    if (!j || j.status !== 'open') return { ok: false, msg: 'الجهاز مش على الترابيزة' };
    if (s.player.activity) return { ok: false, msg: 'خلّص اللي في إيدك الأول' };
    const dev = W.jobDevice(s, j);
    if (!dev) return { ok: false, msg: 'الجهاز مش موجود' };
    if (j.deviceId && dev.seat) return { ok: false, msg: 'فيه زبون قاعد على الجهاز' };
    const opt = W.options(s, j, faultId).find((o) => o.key === optKey && (optKey !== 'inv' || o.uid === optUid));
    if (!opt) return { ok: false, msg: 'اختار قطعة الغيار' };
    const f = DATA.faults[faultId];
    if (opt.cost && !CS.Econ.spend(s, opt.cost, 'parts', opt.label)) return { ok: false, msg: 'مفيش فلوس كفاية (' + U.money(opt.cost) + ')' };
    let stockItem = null;
    if (opt.key === 'stockuse') s.inventory.use[opt.item]--;
    if (opt.key === 'inv') {
      const i = s.inventory.parts.findIndex((p) => p.uid === opt.uid);
      stockItem = s.inventory.parts.splice(i, 1)[0];
    }
    const r = CS.Life.begin(s, { kind: 'repair', label: '🔧 ' + f.name, min: W.repairMinutes(s, faultId), data: { jobId, faultId, opt, stockItem, deviceId: j.deviceId } });
    return r;
  };

  W.finishRepair = (s, data) => {
    const j = W.get(s, data.jobId);
    const opt = data.opt;
    const giveBack = () => {
      if (opt.key === 'new' || opt.key === 'used') W.stock(s, opt.item, !!opt.used, opt.used ? 60 : 100);
      if (opt.key === 'inv' && data.stockItem) s.inventory.parts.push(data.stockItem);
    };
    if (!j) { giveBack(); return; }
    const f = DATA.faults[data.faultId];
    if (data.faultId !== j.faultId) {
      j.attempts++;
      j.wrong.push(data.faultId);
      giveBack();
      CS.State.notify(s, '❌ لسه نفس المشكلة. التشخيص ده غلط' + (opt.key === 'new' || opt.key === 'used' ? '، والقطعة رجعت المخزن' : ''), 'bad', 'error');
      if (!j.deviceId) CS.State.repAdd(s, -0.012);
      W.addXp(s, 4);
      return;
    }
    s.stats.repairsOk++;
    s.workshop.done++;
    W.addXp(s, 14 + Math.round(f.fee[1] / 20));
    CS.State.achieve(s, 'fix');
    if (s.stats.repairsOk >= 25) CS.State.achieve(s, 'fix25');
    CS.State.tut(s, 'repair');
    if (j.deviceId) {
      const d = s.devices.find((x) => x.id === j.deviceId);
      if (d) {
        if (opt.key === 'new' || opt.key === 'used' || opt.key === 'inv') d.parts[f.fix.part] = opt.item;
        d.fault = null;
        d.condition = U.clamp(d.condition + (opt.used ? 4 : 12), 0, 100);
        if (j.faultId === 'dust' || j.faultId === 'conheat') d.dust = 0;
        CS.State.notify(s, '✅ ' + d.name + ' رجع شغال', 'good', 'win');
      }
      s.workshop.jobs.splice(s.workshop.jobs.indexOf(j), 1);
      return;
    }
    j.status = 'ready';
    j.cost = opt.cost || opt.value || 0;
    j.usedPart = !!opt.used;
    CS.State.notify(s, '✅ جهاز ' + j.client + ' جاهز للتسليم', 'good', 'win');
  };

  W.PRICING = {
    low: { name: 'سعر الأصحاب', hint: 'مكسب قليل وسمعة حلوة' },
    fair: { name: 'السعر العادل', hint: 'القطعة + مصنعية معقولة' },
    high: { name: 'سعر غالي', hint: 'ممكن الزبون يزعل' },
    scam: { name: 'ضيف قطعة مغيرتهاش', hint: 'نصب. لو اتكشف سمعتك تقع' }
  };

  W.price = (j, mode) => {
    if (j.comeback) return 0;
    const parts = j.cost;
    if (mode === 'low') return U.round5(parts * 1.04 + j.labor * 0.7);
    if (mode === 'high') return U.round5(parts * 1.3 + j.labor * 1.6);
    if (mode === 'scam') return U.round5(parts * 1.12 + j.labor + 600);
    return U.round5(parts * 1.12 + j.labor);
  };

  W.deliver = (s, jobId, mode) => {
    const j = W.get(s, jobId);
    if (!j || j.status !== 'ready') return { ok: false, msg: 'الجهاز لسه مخلصش' };
    if (!CS.Life.playerAtShop(s) && !CS.Life.employeeOnDuty(s)) return { ok: false, msg: 'مفيش حد في المحل يسلّم' };
    const amount = W.price(j, mode);
    const late = day(s) > j.deadline;
    const final = late ? U.round5(amount * 0.8) : amount;
    s.workshop.jobs.splice(s.workshop.jobs.indexOf(j), 1);
    if (final) CS.Econ.earn(s, final, 'repair', 'صيانة جهاز ' + j.client);
    let stars = j.attempts ? 3.8 : 4.6;
    if (late) stars -= 1.2;
    if (mode === 'low') stars += 0.4;
    if (mode === 'high' && U.chance(s, 0.45)) { stars -= 1.6; CS.State.log(s, j.client + ': "غالي أوي يا ابني!"', 'warn'); }
    if (mode === 'scam') {
      if (U.chance(s, 0.35)) s.workshop.comebacks.push({ day: day(s) + U.randInt(s, 2, 6), scam: true, client: j.client, amount: final });
    }
    if (j.comeback) stars = 4;
    CS.State.rate(s, U.clamp(stars, 1, 5), 0.05);
    if (j.usedPart && !j.comeback && U.chance(s, 0.22)) s.workshop.comebacks.push({ day: day(s) + U.randInt(s, 3, 8), client: j.client, job: JSON.parse(JSON.stringify(j)) });
    return { ok: true, msg: final ? 'قبضت ' + U.money(final) : 'سلّمت الجهاز من غير فلوس' };
  };

  /* ---------- التجميع ---------- */
  /* sel: {cat: {src: 'new'|'used'|'inv', id, uid}} */
  W.selParts = (sel) => Object.fromEntries(DATA.catOrder.map((c) => [c, sel[c] ? sel[c].id : null]));
  W.selCost = (s, sel) =>
    DATA.catOrder.reduce((a, c) => {
      const v = sel[c];
      if (!v || v.src === 'inv') return a;
      return a + (v.src === 'used' ? CS.Econ.usedPartPrice(s, v.id) : CS.Econ.partPrice(s, v.id));
    }, 0);

  W.orderProblems = (s, o, sel) => {
    const T = DATA.buildTypes[o.type];
    const parts = W.selParts(sel);
    const out = CS.Devices.compat(parts, false);
    if (T.monitor && !parts.monitor) out.push('الزبون طالب شاشة مع الجهاز');
    if (T.monitor && !parts.periph) out.push('ناقص كيبورد وماوس');
    const ram = parts.ram && DATA.partById[parts.ram];
    const sto = parts.storage && DATA.partById[parts.storage];
    if (ram && ram.gb < T.minRam) out.push('محتاج رام ' + T.minRam + ' جيجا على الأقل');
    if (sto && sto.gb < T.minGB) out.push('محتاج تخزين ' + T.minGB + ' جيجا على الأقل');
    if (sto && T.ssd && sto.speed < 3) out.push('الزبون عايز SSD مش هارد');
    if (CS.Devices.compat(parts, false).length === 0 && CS.Devices.perfOfParts(parts) < T.minPerf) out.push('الأداء أقل من المطلوب');
    return out;
  };

  W.buildMinutes = (s) => Math.round(80 * W.speed(s));

  function takeParts(s, sel) {
    const cost = W.selCost(s, sel);
    const uids = DATA.catOrder.map((c) => sel[c]).filter((v) => v && v.src === 'inv').map((v) => v.uid);
    if (uids.some((u) => !s.inventory.parts.some((p) => p.uid === u))) return { ok: false, msg: 'قطعة من المخزن مش موجودة' };
    if (cost && !CS.Econ.spend(s, cost, 'parts', 'قطع تجميعة')) return { ok: false, msg: 'محتاج ' + U.money(cost) };
    s.inventory.parts = s.inventory.parts.filter((p) => !uids.includes(p.uid));
    return { ok: true, cost };
  }

  W.build = (s, orderId, sel) => {
    const o = W.order(s, orderId);
    if (!o || o.status !== 'open') return { ok: false, msg: 'الطلب مش متاح' };
    if (s.player.activity) return { ok: false, msg: 'خلّص اللي في إيدك الأول' };
    const probs = W.orderProblems(s, o, sel);
    if (probs.length) return { ok: false, msg: probs[0] };
    if (W.selCost(s, sel) > o.budget) return { ok: false, msg: 'التكلفة أعلى من ميزانية الزبون' };
    const t = takeParts(s, sel);
    if (!t.ok) return t;
    o.status = 'building';
    const used = DATA.catOrder.some((c) => sel[c] && (sel[c].src === 'used' || DATA.partById[sel[c].id].used));
    return CS.Life.begin(s, { kind: 'build', label: '🖥️ تجميعة ' + o.client, min: W.buildMinutes(s), data: { orderId, parts: W.selParts(sel), used, cost: t.cost } });
  };

  W.finishBuild = (s, data) => {
    const o = W.order(s, data.orderId);
    if (!o) return;
    s.workshop.orders.splice(s.workshop.orders.indexOf(o), 1);
    const T = DATA.buildTypes[o.type];
    const late = day(s) > o.deadline;
    const pay = late ? U.round50(o.budget * 0.9) : o.budget;
    CS.Econ.earn(s, pay, 'build', 'تجميعة ' + o.client);
    const perf = CS.Devices.perfOfParts(data.parts);
    let stars = 4.2 + U.clamp(perf - T.minPerf, 0, 0.8);
    const psu = DATA.partById[data.parts.psu];
    if (psu.quality < 0.6) stars -= 0.7;
    if (data.used) stars -= 0.3;
    if (late) stars -= 1;
    CS.State.rate(s, U.clamp(stars, 1, 5), 0.07);
    s.workshop.builds++;
    W.addXp(s, 45);
    CS.State.achieve(s, 'build');
    CS.State.notify(s, '🖥️ سلّمت تجميعة ' + o.client + ' وقبضت ' + U.money(pay), 'good', 'win');
    if (psu.quality < 0.6 && U.chance(s, 0.3)) s.workshop.comebacks.push({ day: day(s) + U.randInt(s, 4, 10), burnt: true, client: o.client });
  };

  /* تجميع جهاز جديد للمحل */
  W.shopBuild = (s, sel) => {
    if (s.player.activity) return { ok: false, msg: 'خلّص اللي في إيدك الأول' };
    if (s.devices.length >= CS.Devices.slots(s)) return { ok: false, msg: 'مفيش مكان فاضي، كبّر المحل الأول' };
    const parts = W.selParts(sel);
    const probs = CS.Devices.compat(parts, true);
    if (probs.length) return { ok: false, msg: probs[0] };
    const t = takeParts(s, sel);
    if (!t.ok) return t;
    const used = DATA.catOrder.filter((c) => sel[c] && (sel[c].src !== 'new' || DATA.partById[sel[c].id].used)).length;
    return CS.Life.begin(s, { kind: 'shopbuild', label: '🖥️ تجميع جهاز للمحل', min: W.buildMinutes(s), data: { parts, used } });
  };
  W.finishShopBuild = (s, data) => {
    const Dev = CS.Devices;
    if (s.devices.length >= Dev.slots(s)) {
      for (const id of Object.values(data.parts)) if (id && DATA.partById[id].price) W.stock(s, id, false, 100);
      CS.State.notify(s, 'مفيش مكان، القطع رجعت المخزن', 'warn');
      return;
    }
    const d = Dev.makePC(s, data.parts, Dev.nextName(s, 'pc'));
    d.condition = U.clamp(100 - data.used * 5, 55, 100);
    s.devices.push(d);
    W.addXp(s, 35);
    Dev.afterAdd(s, d);
  };

  /* ---------- أجهزة المحل ---------- */
  W.ownJob = (s, deviceId) => {
    const d = s.devices.find((x) => x.id === deviceId);
    if (!d || !d.fault) return null;
    let j = s.workshop.jobs.find((x) => x.deviceId === deviceId);
    if (!j) {
      j = {
        id: U.nextId(s, 'j'), client: d.name, deviceId, rig: d.kind, rigName: d.name, parts: d.parts || {},
        faultId: d.fault.id, symptom: d.fault.symptom, testsDone: {}, status: 'open', attempts: 0,
        created: s.time.minute, deadline: 99999, labor: 0, cost: 0, usedPart: false, comeback: false, wrong: []
      };
      s.workshop.jobs.push(j);
    } else {
      j.parts = d.parts || {};
    }
    return j;
  };

  /* ---------- المخزن ---------- */
  W.stock = (s, id, used, cond) => {
    s.inventory.parts.push({ uid: U.nextId(s, 'p'), id, used: used || !!DATA.partById[id].used, cond: Math.round(cond || 100) });
  };
  W.buyStock = (s, id, used) => {
    const price = used ? CS.Econ.usedPartPrice(s, id) : CS.Econ.partPrice(s, id);
    if (!CS.Econ.spend(s, price, 'parts', DATA.partById[id].name)) return { ok: false, msg: 'مفيش فلوس كفاية' };
    W.stock(s, id, used, used ? 70 : 100);
    return { ok: true, msg: 'اتحطت في المخزن' };
  };
  W.stockValue = (s, item) => U.round5((item.used ? CS.Econ.usedPartPrice(s, item.id) : CS.Econ.partPrice(s, item.id)) * 0.7);
  W.sellStock = (s, uid) => {
    const i = s.inventory.parts.findIndex((p) => p.uid === uid);
    if (i < 0) return { ok: false, msg: 'القطعة مش موجودة' };
    const item = s.inventory.parts[i];
    const v = W.stockValue(s, item);
    s.inventory.parts.splice(i, 1);
    CS.Econ.earn(s, v, 'sell', 'بيع ' + DATA.partById[item.id].name);
    return { ok: true, msg: 'بعتها بـ ' + U.money(v) };
  };
  W.buyUse = (s, id) => {
    const price = CS.Econ.usePrice(s, id);
    if (!CS.Econ.spend(s, price, 'parts', DATA.consumables[id].name)) return { ok: false, msg: 'مفيش فلوس كفاية' };
    s.inventory.use[id] = (s.inventory.use[id] || 0) + 1;
    return { ok: true };
  };

  W.daily = (s, d) => {
    for (const j of s.workshop.jobs.slice()) {
      if (j.deviceId || j.status === 'new') continue;
      if (d > j.deadline + 2) {
        s.workshop.jobs.splice(s.workshop.jobs.indexOf(j), 1);
        CS.State.repAdd(s, -0.15);
        CS.State.notify(s, '😠 ' + j.client + ' أخد جهازه زعلان من التأخير', 'bad', 'error');
      }
    }
    for (const o of s.workshop.orders.slice()) {
      if (o.status === 'open' && d > o.deadline + 2) {
        s.workshop.orders.splice(s.workshop.orders.indexOf(o), 1);
        CS.State.repAdd(s, -0.12);
        CS.State.notify(s, '😠 ' + o.client + ' لغى طلب التجميعة', 'bad');
      }
    }
    for (const cb of s.workshop.comebacks.slice()) {
      if (cb.day > d) continue;
      s.workshop.comebacks.splice(s.workshop.comebacks.indexOf(cb), 1);
      if (cb.scam) {
        const refund = Math.min(s.money.cash, cb.amount);
        CS.Econ.spend(s, refund, 'fines', 'رجّعت فلوس ' + cb.client);
        CS.State.repAdd(s, -0.45);
        CS.State.msg(s, { from: cb.client, face: '😡', title: 'اتنصب عليا!', body: 'وديت الجهاز لواحد تاني وقالي القطعة دي مغيّرتهاش! فضحتك في المنطقة كلها ورجّعت فلوسي.' });
      } else if (cb.burnt) {
        CS.State.repAdd(s, -0.25);
        CS.State.msg(s, { from: cb.client, face: '😤', title: 'الباور فرقع', body: 'الباور اللي ركبته في التجميعة ولّع وأخد معاه حاجات. ده آخر تعامل بينا.' });
      } else if (cb.job) {
        const j = Object.assign({}, cb.job, { id: U.nextId(s, 'j'), status: 'open', comeback: true, testsDone: {}, wrong: [], attempts: 0, created: s.time.minute, deadline: d + 2 });
        const faults = ['psu', 'ram', 'disk', 'windows', 'dust', 'virus'];
        j.faultId = U.pick(s, faults);
        j.symptom = U.pick(s, DATA.faults[j.faultId].symptoms);
        s.workshop.jobs.push(j);
        CS.State.msg(s, { from: j.client, face: '🙁', title: 'الجهاز عطل تاني', body: 'القطعة المستعملة اللي ركبتها شكلها مضربتش معانا. الجهاز رجعلك ومش هدفع حاجة المرة دي.' });
      }
    }
  };

  CS.Workshop = W;
})(typeof globalThis !== 'undefined' ? globalThis : window);
