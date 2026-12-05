/* اختبار عشوائي: أوامر عشوائية كتير مع مرور الوقت، والتأكد إن مفيش أعطال ولا أرقام غلط.
   التشغيل: node tools/fuzz.js [عدد الجولات] */
'use strict';
const { load, invariants } = require('./simulate.js');

function mulberry(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function round(seed, steps) {
  const CS = load();
  const R = mulberry(seed);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const { Engine: En, Life: L, Workshop: W, Customers: C, Econ: E, Devices: Dev, Events: Ev, DATA, Cal } = CS;
  let s = CS.State.create({ seed, difficulty: pick(['easy', 'real', 'hard']) });
  s.money.cash += Math.floor(R() * 4) * 60000;
  const actions = [
    () => En.open(s), () => En.close(s, 'x'),
    () => { const c = pick(C.waiting(s)); const d = pick(s.devices); if (c && d) C.seat(s, c.id, d.id); },
    () => C.autoSeat(s),
    () => { const c = pick(C.playing(s)); if (c) C.endSession(s, c.id, 'kicked'); },
    () => L.doActivity(s, pick(Object.keys(DATA.activities)), { closeShop: R() < 0.5, wake: R() < 0.5 ? Math.floor(R() * 24) : undefined, hours: R() < 0.3 ? 1 + Math.floor(R() * 10) : undefined }),
    () => L.cancel(s),
    () => L.cleanShop(s),
    () => { const d = pick(s.devices); if (d) L.cleanDevice(s, d.id); },
    () => { const d = pick(s.devices.filter((x) => x.kind === 'pc')); if (!d) return; const p = pick(DATA.parts); const inv = s.inventory.parts.find((x) => x.id === p.id); L.upgradeDevice(s, d.id, p.cat, p.id, inv && R() < 0.5 ? inv.uid : null); },
    () => { const d = pick(s.devices); if (d && R() < 0.3) Dev.sell(s, d.id); },
    () => Dev.buyPreset(s, pick(DATA.presets).id),
    () => Dev.buyConsole(s, pick(['old', 'new'])),
    () => { const d = pick(s.devices); if (d) Dev.setChair(s, d, pick(Object.keys(DATA.chairs))); },
    () => { const d = pick(s.devices); if (d && R() < 0.2) Dev.breakDevice(s, d, Dev.pickFault(s, d, R() < 0.5, 90)); },
    () => { const d = pick(s.devices.filter((x) => x.fault)); if (d) W.ownJob(s, d.id); },
    () => { const j = pick(s.workshop.jobs); if (j) W.accept(s, j.id); },
    () => { const j = pick(s.workshop.jobs); if (j && R() < 0.1) W.reject(s, j.id); },
    () => { const j = pick(s.workshop.jobs); if (j) W.test(s, j.id, pick(Object.keys(DATA.tests))); },
    () => { const j = pick(s.workshop.jobs); if (!j) return; const g = R() < 0.5 ? j.faultId : pick(Object.keys(DATA.faults)); const o = pick(W.options(s, j, g)); if (o) W.repair(s, j.id, g, o.key, o.uid); W.suspects(s, j); },
    () => { const j = pick(s.workshop.jobs.filter((x) => x.status === 'ready')); if (j) W.deliver(s, j.id, pick(['low', 'fair', 'high', 'scam'])); },
    () => { const o = pick(s.workshop.orders); if (!o) return; W.accept(s, o.id); const sel = {}; for (const id of DATA.buildTypes[o.type].ref) { const inv = s.inventory.parts.find((x) => x.id === id); sel[DATA.partById[id].cat] = inv && R() < 0.5 ? { src: 'inv', id, uid: inv.uid } : { src: R() < 0.2 ? 'used' : 'new', id }; } if (!sel.cooler) sel.cooler = { src: 'new', id: 'cool_stock' }; if (R() < 0.2) { const p = pick(DATA.parts); sel[p.cat] = { src: 'new', id: p.id }; } W.build(s, o.id, sel); },
    () => { const sel = {}; for (const id of pick(DATA.presets).parts ? Object.values(pick(DATA.presets).parts) : []) if (id) sel[DATA.partById[id].cat] = { src: 'new', id }; if (R() < 0.4) W.shopBuild(s, sel); },
    () => W.buyStock(s, pick(DATA.parts).id, R() < 0.5),
    () => { const p = pick(s.inventory.parts); if (p) W.sellStock(s, p.uid); },
    () => W.buyUse(s, pick(Object.keys(DATA.consumables))),
    () => En.restock(s, pick(Object.keys(DATA.buffet))),
    () => En.buyPaper(s),
    () => En.buyUpgrade(s, pick(Object.keys(DATA.upgrades))),
    () => En.buyTool(s, pick(Object.keys(DATA.tools))),
    () => { if (R() < 0.2) En.expand(s); },
    () => En.setPlan(s, pick(Object.keys(DATA.internet))),
    () => En.topup(s),
    () => En.install(s, pick(DATA.games).id, R() < 0.4),
    () => En.licenseGame(s, pick(DATA.games).id),
    () => { if (R() < 0.3) En.uninstall(s, pick(DATA.games).id); },
    () => { const b = pick(E.unpaid(s)); if (b) E.payBill(s, b.id); },
    () => { const l = pick(s.money.loans); if (l) E.payLoan(s, l.id, R() < 0.5 ? l.left : Math.ceil(R() * l.left)); },
    () => { if (R() < 0.1) E.takeFinance(s); },
    () => { if (R() < 0.2) E.joinGam3eya(s, 2 + Math.floor(R() * 9)); },
    () => { const d = pick(s.customers.debts); if (d) (R() < 0.8 ? C.collect : C.forgive)(s, d.id); },
    () => { const c = pick(s.staff.candidates); if (c) L.hire(s, c.id); },
    () => { if (R() < 0.15) L.fire(s); },
    () => L.setShift(s, Math.floor(R() * 24) * 60, Math.floor(R() * 24) * 60),
    () => Ev.market(s, pick(Object.keys(Ev.MARKETING))),
    () => Ev.antivirus(s),
    () => Ev.tournament(s),
    () => { if (R() < 0.3) Ev.payDream(s); },
    () => { const q = s.decisions[0]; if (q) Ev.resolve(s, q.id, R() < 0.5 ? 0 : 1); },
    () => { if (R() < 0.1) Ev.fire(s, pick(['blackout', 'netdown', 'match', 'raid']), {}); },
    () => { if (R() < 0.3) En.skipActivity(s); },
    () => { s.shop.policy.autoSeat = R() < 0.7; s.shop.policy.credit = pick(['none', 'regulars', 'all']); s.shop.policy.kidsSchool = pick(['allow', 'refuse']); s.shop.policy.autoClose = R() < 0.7; },
    () => { const k = pick(Object.keys(s.shop.prices)); s.shop.prices[k] = 5 + Math.floor(R() * 20) * 5; }
  ];
  for (let i = 0; i < steps && !s.over; i++) {
    if (R() < 0.08) {
      try { pick(actions)(); } catch (e) { throw new Error('seed ' + seed + ' step ' + i + ': ' + e.stack); }
    }
    if (R() < 0.004) En.open(s);
    /* ندفع الفواتير أغلب الأيام عشان الجولة تطول */
    if (i % 1440 === 700 && R() < 0.97) for (const b of E.unpaid(s)) { if (s.money.cash < b.amount) s.money.cash += b.amount; E.payBill(s, b.id); }
    try { En.tick(s); } catch (e) { throw new Error('seed ' + seed + ' tick ' + i + ': ' + e.stack); }
    if (i % 53 === 0) invariants(CS, s, 'fuzz ' + seed);
    if (i % 9000 === 4500) { s = CS.State.deserialize(CS.State.serialize(s)); invariants(CS, s, 'reload ' + seed); }
  }
  return { days: Cal.day(s.time.minute), over: s.over && s.over.reason };
}

if (require.main === module) {
  const n = Number(process.argv[2] || 20);
  const out = {};
  let days = 0;
  for (let k = 1; k <= n; k++) {
    const r = round(k * 7919, Number(process.argv[3] || 120000));
    out[r.over || 'شغالة'] = (out[r.over || 'شغالة'] || 0) + 1;
    days += r.days;
  }
  console.log('نجح', n, 'جولة، متوسط الأيام', Math.round(days / n), out);
}

module.exports = { round };
