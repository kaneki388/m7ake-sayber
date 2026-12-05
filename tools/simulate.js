/* محاكاة بدون واجهة: لاعب آلي بيلعب شهور عشان نتأكد من التوازن ومفيش أخطاء.
   التشغيل: node tools/simulate.js [عدد الأيام] [easy|real|hard] [seed] */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILES = ['util', 'data', 'calendar', 'state', 'economy', 'devices', 'customers', 'workshop', 'life', 'events', 'engine'];

function load() {
  const ctx = { console, Intl, Date, JSON, Math };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of FILES) {
    const file = path.join(__dirname, '..', 'js', 'core', f + '.js');
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
  }
  return ctx.CS;
}

function invariants(CS, s, where) {
  const bad = (m) => { throw new Error('خلل (' + where + '، يوم ' + CS.Cal.day(s.time.minute) + '): ' + m); };
  if (!Number.isFinite(s.money.cash) || s.money.cash < 0) bad('cash ' + s.money.cash);
  for (const k of ['energy', 'food', 'health', 'mood', 'family', 'friends']) {
    const v = s.player[k];
    if (!Number.isFinite(v) || v < -0.001 || v > 100.001) bad(k + ' ' + v);
  }
  if (!Number.isFinite(s.reputation.score)) bad('rep');
  for (const d of s.devices) {
    if (!Number.isFinite(d.condition) || !Number.isFinite(d.dust)) bad('device numbers ' + d.name);
    if (d.seat) {
      const c = s.customers.list.find((x) => x.id === d.seat);
      if (!c || c.deviceId !== d.id) bad('seat mismatch ' + d.name);
      if (d.fault) bad('seated on broken ' + d.name);
    }
    if (d.kind === 'pc' && CS.Devices.compat(d.parts, true).length) bad('incompatible ' + d.name + ' ' + CS.Devices.compat(d.parts, true));
  }
  for (const c of s.customers.list) {
    if (c.state === 'play' && !s.devices.some((d) => d.id === c.deviceId && d.seat === c.id)) bad('player without device');
  }
  for (const [k, b] of Object.entries(s.shop.buffet)) if (b.stock < 0) bad('stock ' + k);
  for (const [k, v] of Object.entries(s.inventory.use)) if (v < 0) bad('use ' + k);
  if (!Number.isFinite(s.shop.kwhMonth)) bad('kwh');
  for (const b of s.money.bills) if (!Number.isFinite(b.amount)) bad('bill ' + b.name);
}

function bot(CS, s, st) {
  const { Cal, Engine: En, Life: L, Workshop: W, Customers: C, Econ: E, Devices: Dev, Events: Ev, DATA, U } = CS;
  const m = s.time.minute;
  const tod = Cal.tod(m);
  const day = Cal.day(m);

  while (s.decisions.length) {
    const q = s.decisions[0];
    const r = Ev.resolve(s, q.id, s.money.cash > 6000 ? 0 : 1);
    if (!r.ok) Ev.resolve(s, q.id, 1);
    if (s.decisions[0] === q) s.decisions.shift();
  }

  /* الفواتير */
  for (const b of E.unpaid(s)) if (b.due - day <= 2 && s.money.cash >= b.amount) E.payBill(s, b.id);
  for (const l of s.money.loans.slice()) {
    if (l.kind !== 'finance' && s.money.cash > l.left + 8000) E.payLoan(s, l.id, l.left);
  }
  s.shop.policy.autoSeat = true;

  if (s.player.activity) return;

  const p = s.player;
  if (p.energy < 22 || (tod >= 23 * 60 && p.energy < 75) || (tod < 5 * 60 && p.energy < 80)) {
    En.close(s, 'bot');
    L.doActivity(s, 'sleep', { wake: 9, closeShop: true });
    return;
  }
  if (p.health < 45 && s.money.cash > 1000 && tod > 600 && tod < 1300) { L.doActivity(s, 'doctor', { closeShop: true }); return; }
  if (p.food < 35 && s.money.cash > 60) { L.doActivity(s, 'koshary'); return; }
  if (p.mood < 30 && tod > 12 * 60 && s.money.cash > 100) { L.doActivity(s, 'friends', { closeShop: true }); return; }
  if (tod >= 10 * 60 && tod < 21 * 60 && !s.shop.open) En.open(s);

  for (const [id, b] of Object.entries(s.shop.buffet)) {
    if (['tea', 'soda', 'chips', 'water', 'indomie'].includes(id) && b.stock <= 3 && s.money.cash > 3000) En.restock(s, id);
  }
  if (s.shop.upgrades.printer && s.shop.paper < 60 && s.money.cash > 1000) En.buyPaper(s);
  if (En.quotaLeft(s) < 8 && s.money.cash > 1500) {
    if (s.shop.internet.plan === 'p30a') En.setPlan(s, 'p30b');
    else if (s.shop.internet.plan === 'p30b' && s.devices.length > 7) En.setPlan(s, 'p70b');
    else En.topup(s);
  }

  /* رجّع الألعاب المهمة لو ناقصة */
  for (const id of ['kora', 'harb', 'jazira', 'maka3b', 'qabda', 'zilal', 'sibaq']) {
    const g = DATA.gameById[id];
    if (!s.library.installed[id] && !s.library.downloads.some((x) => x.id === id) && s.money.cash > g.license + 4000 && s.library.downloads.length < 2) En.install(s, id, false);
  }

  /* أعطال أجهزة المحل */
  for (const d of s.devices) {
    if (!d.fault || d.seat) continue;
    const j = W.ownJob(s, d.id);
    if (diagnose(CS, s, j, st)) return;
  }
  /* الورشة */
  for (const j of s.workshop.jobs.slice()) {
    if (j.status === 'new') W.accept(s, j.id);
    if (j.status === 'ready') { W.deliver(s, j.id, 'fair'); st.delivered++; }
  }
  for (const j of s.workshop.jobs) {
    if (j.status === 'open' && !j.deviceId && s.money.cash > 1500) {
      if (diagnose(CS, s, j, st)) return;
    }
  }
  for (const o of s.workshop.orders.slice()) {
    if (o.status === 'new') W.accept(s, o.id);
    if (o.status === 'open' && s.money.cash > o.budget + 4000) {
      const sel = {};
      for (const id of DATA.buildTypes[o.type].ref) sel[DATA.partById[id].cat] = { src: 'new', id };
      sel.cooler = sel.cooler || { src: 'new', id: 'cool_stock' };
      const r = W.build(s, o.id, sel);
      if (r.ok) { st.builds++; return; }
      st.buildFail[r.msg] = (st.buildFail[r.msg] || 0) + 1;
    }
  }

  const dusty = s.devices.find((d) => d.dust > 55 && !d.seat && !d.fault);
  if (dusty) { L.cleanDevice(s, dusty.id); return; }
  if (s.shop.cleanliness < 35 && C.waiting(s).length < 2) { L.cleanShop(s); return; }

  /* استثمار */
  const cash = s.money.cash;
  if (!s.shop.tools.tester && cash > 6000) En.buyTool(s, 'tester');
  if (!s.shop.tools.spare && cash > 16000) En.buyTool(s, 'spare');
  if (!s.shop.tools.blower && cash > 9000) En.buyTool(s, 'blower');
  const reserve = 14000;
  if (!s.staff.employee && day > 12 && cash > 30000) {
    const c = s.staff.candidates.slice().sort((a, b) => b.honesty - a.honesty)[0];
    if (c) L.hire(s, c.id);
  }
  if (Dev.pirated(s) && cash > reserve + 3000) {
    for (const [id, v] of Object.entries(s.library.installed)) if (v.pirated) En.licenseGame(s, id);
  }
  if (!Dev.hasAntivirus(s) && cash > reserve) Ev.antivirus(s);
  if (s.devices.length >= Dev.slots(s) && s.shop.level < 4 && cash > DATA.shopLevels[s.shop.level + 1].cost + reserve + 20000) En.expand(s);
  else if (s.devices.length < Dev.slots(s) && cash > Dev.presetPrice(s, 'pre_usedgame') + reserve) {
    Dev.buyPreset(s, cash > 70000 ? 'pre_mid' : 'pre_usedgame');
  } else if (s.devices.length < Dev.slots(s) && s.devices.length < 6 && cash > Dev.presetPrice(s, 'pre_office') + 7000) {
    Dev.buyPreset(s, 'pre_office');
  } else if (!s.shop.upgrades.fridge && cash > 25000) En.buyUpgrade(s, 'fridge');
  else if (!s.shop.upgrades.ac && cash > 45000) En.buyUpgrade(s, 'ac');
  else if (!s.shop.upgrades.router && cash > 30000) En.buyUpgrade(s, 'router');
  else if (!s.shop.upgrades.ups && cash > 35000) En.buyUpgrade(s, 'ups');
  else {
    const plastic = s.devices.find((d) => d.chair === 'plastic' && !d.seat);
    if (plastic && cash > reserve + 6000) Dev.setChair(s, plastic, 'office');
  }
  if (s.devices.length >= 9 && DATA.dream[s.goals.dream] && s.money.cash > DATA.dream[s.goals.dream].cost + 40000) Ev.payDream(s);
}

function diagnose(CS, s, j, st) {
  const { Workshop: W, DATA } = CS;
  if (!j || j.status !== 'open') return false;
  const dev = W.jobDevice(s, j);
  let guess = null;
  if (j.deviceId && dev && dev.fault && dev.fault.known) guess = dev.fault.id;
  else {
    const sus = W.suspects(s, j);
    if (Object.keys(j.testsDone).length && sus.length === 1) guess = sus[0];
    else {
      for (const t of ['boot', 'look', 'psu', 'disk', 'scan', 'temp', 'cable', 'mem', 'gpu']) {
        if (j.testsDone[t] || W.testInfo(s, t).missing) continue;
        const r = W.test(s, j.id, t);
        if (r.ok) return true;
      }
      guess = sus.sort((a, b) => DATA.faults[b].w - DATA.faults[a].w)[0];
    }
  }
  if (!guess) return false;
  const opts = W.options(s, j, guess);
  const opt = opts.find((o) => o.key === 'stockuse' || o.key === 'inv') || opts.find((o) => o.key === 'free' || o.key === 'buyuse' || o.key === 'new');
  if (!opt) return false;
  const r = W.repair(s, j.id, guess, opt.key, opt.uid);
  if (r.ok) st.repairs++;
  return r.ok;
}

function run(days, difficulty, seed, quiet) {
  const CS = load();
  let s = CS.State.create({ seed, difficulty, name: 'تجربة' });
  const st = { delivered: 0, repairs: 0, builds: 0, buildFail: {}, events: {} };
  CS.bus.on((type, data) => { if (type === 'event') st.events[data.id] = (st.events[data.id] || 0) + 1; });
  const end = days * 1440 + 9 * 60;
  const rows = [];
  let lastDay = 0;
  while (s.time.minute < end && !s.over) {
    bot(CS, s, st);
    CS.Engine.tick(s);
    const d = CS.Cal.day(s.time.minute);
    if (s.time.minute % 97 === 0) invariants(CS, s, 'tick');
    if (d !== lastDay) {
      lastDay = d;
      invariants(CS, s, 'newday');
      if (d % 10 === 0 || d === 1 || d === 3 || d === 5) {
        const h = s.money.history.slice(-7);
        const avg = (f) => Math.round(h.reduce((a, x) => a + f(x), 0) / h.length);
        rows.push({
          day: d, cash: Math.round(s.money.cash), 'in/d': avg((x) => x.in), 'out/d': avg((x) => x.out), served: avg((x) => x.served), lost: avg((x) => x.lost),
          rep: s.reputation.score.toFixed(2), dev: s.devices.length, lvl: s.shop.level, broken: s.devices.filter((x) => x.fault).length,
          fix: st.repairs, build: st.builds, dream: s.goals.dream, hp: Math.round(s.player.health), mood: Math.round(s.player.mood), debt: s.money.loans.reduce((a, l) => a + l.left, 0)
        });
      }
      if (d === 20) {
        const json = CS.State.serialize(s);
        s = CS.State.deserialize(json);
        invariants(CS, s, 'reload');
      }
    }
  }
  if (!quiet) {
    console.log('الصعوبة:', difficulty, 'seed:', seed);
    console.table(rows);
    console.log('أحداث:', st.events, 'فشل تجميع:', st.buildFail);
    console.log('إنجازات:', Object.keys(s.goals.achievements).join(', '));
    console.log(s.over ? 'خسارة: ' + s.over.reason + ' يوم ' + s.over.day : 'خلصت المحاكاة بدون خسارة');
    const cats = {};
    for (const h of s.money.history.slice(-30)) {
      for (const [k, v] of Object.entries(h.cats.in)) cats['+' + k] = (cats['+' + k] || 0) + v;
      for (const [k, v] of Object.entries(h.cats.out)) cats['-' + k] = (cats['-' + k] || 0) + v;
    }
    console.log('آخر 30 يوم:', cats);
  }
  return { s, st, CS };
}

if (require.main === module) {
  const days = Number(process.argv[2] || 60);
  const difficulty = process.argv[3] || 'real';
  const seed = Number(process.argv[4] || 12345);
  const t = Date.now();
  run(days, difficulty, seed);
  console.log('وقت التنفيذ:', Date.now() - t, 'ms');
}

module.exports = { load, run, invariants };
