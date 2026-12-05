/* الأجهزة: الأداء، التوافق، الحرارة، التهالك والأعطال، التطوير والبيع. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const U = CS.U;
  const DATA = CS.DATA;

  const Dev = {};
  const P = (id) => (id ? DATA.partById[id] : null);

  Dev.makePC = (s, parts, name) => ({
    id: U.nextId(s, 'pc'), kind: 'pc', name, parts: Object.assign({}, parts),
    chair: 'plastic', condition: 100, dust: 0, fault: null, seat: null, hours: 0
  });

  Dev.makeConsole = (s, type, name) => ({
    id: U.nextId(s, 'con'), kind: 'console', type, name,
    chair: 'plastic', condition: 100, dust: 0, fault: null, seat: null, hours: 0
  });

  Dev.nextName = (s, kind) => {
    const base = kind === 'console' ? 'بلاي ' : 'جهاز ';
    for (let i = 1; i < 100; i++) {
      if (!s.devices.some((d) => d.name === base + i)) return base + i;
    }
    return base + s.devices.length;
  };

  Dev.perfOfParts = (parts) => {
    const cpu = P(parts.cpu);
    const ram = P(parts.ram);
    const sto = P(parts.storage);
    const gpu = P(parts.gpu);
    if (!cpu || !ram || !sto) return 0;
    const g = gpu ? gpu.score : cpu.igpu;
    let v = 0.55 * g + 0.25 * cpu.score + 0.2 * ram.score;
    v = Math.min(v, g + 1.0, cpu.score + 1.2);
    if (sto.speed === 1) v -= 0.25;
    if (sto.speed === 5) v += 0.05;
    return Math.max(0, Math.round(v * 100) / 100);
  };

  Dev.perf = (d) => (d.kind === 'console' ? DATA.consoles[d.type].perf : Dev.perfOfParts(d.parts));

  Dev.category = (d) => {
    if (d.kind === 'console') return d.type === 'new' ? 'console_new' : 'console';
    const p = Dev.perf(d);
    return p >= 4 ? 'ultra' : p >= 2.4 ? 'gaming' : 'basic';
  };
  Dev.fair = (d) => DATA.categories[Dev.category(d)].fair;
  Dev.price = (s, d) => s.shop.prices[Dev.category(d)];
  Dev.stars = (d) => U.clamp(Math.round(Dev.perf(d)), 1, 5);

  Dev.storage = (d) => {
    if (d.kind === 'console') return DATA.consoles[d.type].storage;
    const sto = P(d.parts.storage);
    return sto ? sto.gb - 60 : 0;
  };

  /* الألعاب المتثبتة على جهاز: بالأكتر شعبية لحد ما المساحة تخلص */
  Dev.games = (s, d) => {
    const free = Dev.storage(d);
    let used = 0;
    const list = [];
    const ids = Object.keys(s.library.installed)
      .map((id) => DATA.gameById[id])
      .filter((g) => g && g.platforms.includes(d.kind))
      .sort((a, b) => b.pop - a.pop || a.size - b.size);
    for (const g of ids) {
      if (used + g.size <= free) {
        used += g.size;
        list.push(g.id);
      }
    }
    return list;
  };

  /* جودة تشغيل لعبة على جهاز من 0 (مش شغالة) لـ 1 */
  Dev.quality = (d, gameId, throttle) => {
    const g = DATA.gameById[gameId];
    const q = Dev.perf(d) - (throttle ? 0.4 : 0) - g.tier;
    if (q >= 0.4) return 1;
    if (q >= 0) return 0.85;
    if (q >= -0.35) return 0.55;
    if (q >= -0.8) return 0.25;
    return 0;
  };
  Dev.canRun = (s, d, gameId) => Dev.games(s, d).includes(gameId) && Dev.quality(d, gameId) >= 0.25;

  Dev.requiredWatts = (parts) => {
    const cpu = P(parts.cpu);
    const gpu = P(parts.gpu);
    return (cpu ? cpu.watts : 65) + (gpu ? gpu.watts : 0) + 150;
  };

  /* مشاكل التوافق. needScreen: لازم شاشة وكيبورد (أجهزة المحل) */
  Dev.compat = (parts, needScreen) => {
    const cpu = P(parts.cpu), mb = P(parts.mb), ram = P(parts.ram), gpu = P(parts.gpu);
    const psu = P(parts.psu), box = P(parts.case), cool = P(parts.cooler), sto = P(parts.storage);
    const out = [];
    const need = { cpu, mb, ram, storage: sto, psu, case: box, cooler: cool };
    if (needScreen) { need.monitor = P(parts.monitor); need.periph = P(parts.periph); }
    for (const [cat, v] of Object.entries(need)) if (!v) out.push('ناقص: ' + DATA.cats[cat]);
    if (cpu && mb && cpu.socket !== mb.socket) out.push('المعالج سوكت ' + cpu.socket + ' واللوحة سوكت ' + mb.socket);
    if (ram && mb && ram.type !== mb.ram) out.push('اللوحة محتاجة رام ' + mb.ram + ' مش ' + ram.type);
    if (mb && box && !box.forms.includes(mb.form)) out.push('اللوحة ' + mb.form + ' مش هتدخل في الكيسة دي');
    if (cpu && !gpu && !cpu.igpu) out.push('المعالج ده من غير كارت مدمج، لازم كارت شاشة');
    if (psu && cpu) {
      const w = Dev.requiredWatts(parts);
      if (psu.watts < w) out.push('الباور ' + psu.watts + ' وات ضعيف، محتاج ' + w + ' وات على الأقل');
    }
    if (cool && cpu && cool.tdp < cpu.watts) out.push('التبريد ضعيف على المعالج ده');
    return out;
  };

  Dev.watts = (d, busy) => {
    if (d.kind === 'console') return busy ? DATA.consoles[d.type].watts : 55;
    const cpu = P(d.parts.cpu), gpu = P(d.parts.gpu), mon = P(d.parts.monitor);
    const screen = mon ? mon.watts : 0;
    if (!busy) return 40 + screen;
    return 55 + (cpu ? cpu.watts * 0.6 : 40) + (gpu ? gpu.watts * 0.8 : 10) + screen;
  };

  Dev.temp = (s, d, busy, ambient) => {
    const amb = ambient != null ? ambient : CS.Engine.insideTemp(s);
    if (d.kind === 'console') return Math.round(amb + (busy ? 36 : 14) + d.dust * 0.28);
    const cpu = P(d.parts.cpu), box = P(d.parts.case), cool = P(d.parts.cooler);
    return Math.round(amb + (busy ? 36 : 14) + d.dust * 0.28 + (cpu && cpu.watts > 100 ? 12 : 0) - (cool ? cool.cooling : 0) - (box ? (box.airflow - 1) * 8 : 0));
  };

  /* ---------- الأعطال ---------- */
  Dev.pirated = (s) => Object.values(s.library.installed).filter((g) => g.pirated).length;
  Dev.hasAntivirus = (s) => (s.shop.antivirusUntil || 0) > CS.Cal.day(s.time.minute);

  Dev.pickFault = (s, d, trouble, temp) => {
    if (d.kind === 'console') {
      return U.weighted(s, [['drift', 5 + (trouble ? 10 : 0)], ['conheat', 1 + d.dust / 15 + (temp > 88 ? 5 : 0)]]);
    }
    const sto = P(d.parts.storage), psu = P(d.parts.psu), mb = P(d.parts.mb);
    const av = Dev.hasAntivirus(s);
    const list = [
      ['periph', 5 + (trouble ? 14 : 0)],
      ['dust', 0.5 + d.dust / 9 + (temp > 88 ? 8 : 0)],
      ['virus', (av ? 0.6 : 4) * (1 + Dev.pirated(s) * 0.35)],
      ['windows', 4],
      ['ram', 1.6],
      ['seat', 1.2],
      ['disk', sto && sto.speed === 1 ? 5 : 1],
      ['psu', psu && psu.quality < 0.6 ? 4 : 0.5],
      ['cable', 1.5],
      ['battery', mb && mb.used ? 2 : 0.4],
      ['gpu', d.parts.gpu ? (temp > 88 ? 3 : 0.7) : 0],
      ['mb', mb && mb.used ? 0.8 : 0.25]
    ];
    return U.weighted(s, list);
  };

  Dev.breakDevice = (s, d, faultId, silent) => {
    if (d.fault) return;
    const f = DATA.faults[faultId];
    d.fault = { id: faultId, since: s.time.minute, known: !!f.obvious, symptom: U.pick(s, f.symptoms) };
    d.testsDone = {};
    if (d.seat) CS.Customers.endSession(s, d.seat, 'fault');
    if (!silent) CS.State.notify(s, '⚠️ ' + d.name + ': ' + d.fault.symptom, 'bad', 'error');
    CS.State.tut(s, 'sawFault');
  };

  /* بيتنفذ كل ساعة لما المحل فاتح */
  Dev.hourly = (s, d) => {
    const busy = !!d.seat;
    const dirt = 1.6 - s.shop.cleanliness / 100;
    d.dust = U.clamp(d.dust + (0.1 + (busy ? 0.28 : 0)) * dirt, 0, 100);
    if (!busy || d.fault) return;
    d.hours++;
    const cust = s.customers.list.find((c) => c.id === d.seat);
    const trouble = cust && cust.type === 'trouble';
    d.condition = U.clamp(d.condition - (trouble ? 0.55 : 0.16), 5, 100);
    const temp = Dev.temp(s, d, true);
    let p = 0.0022 * (1 + (100 - d.condition) / 38);
    if (d.kind === 'pc') {
      const psu = P(d.parts.psu);
      if (psu) p *= 1 + (1 - psu.quality) * 0.8;
    }
    if (temp > 85) p *= 1.8;
    if (temp > 93) p *= 2;
    if (trouble) p *= 2.2;
    if (s.difficulty === 'hard') p *= 1.2;
    if (s.difficulty === 'easy') p *= 0.75;
    if (U.chance(s, p)) Dev.breakDevice(s, d, Dev.pickFault(s, d, trouble, temp));
  };

  Dev.repairNote = (d) => (d.fault && d.fault.known ? DATA.faults[d.fault.id].name : d.fault ? d.fault.symptom : '');

  /* اللي هيتصرف لإصلاح عطل: قطعة أو مستهلك */
  Dev.fixItem = (d, faultId) => {
    const fix = DATA.faults[faultId].fix;
    if (fix.use) {
      let use = fix.use;
      if (use === 'controller') use = d && d.type === 'new' ? 'controller_new' : 'controller_old';
      return { type: 'use', id: use };
    }
    if (fix.part) {
      const cat = fix.part;
      let id = d && d.parts ? d.parts[cat] : null;
      if (cat === 'periph') id = id || 'per_basic';
      if (id === 'psu_noname') id = 'psu_500';
      if (id === 'hdd_1t') id = 'ssd_512';
      return id ? { type: 'part', id, cat } : null;
    }
    return { type: 'none' };
  };

  /* ---------- التطوير والبيع ---------- */
  Dev.upgradeProblems = (d, cat, partId) => Dev.compat(Object.assign({}, d.parts, { [cat]: partId }), true);

  Dev.applyPart = (s, d, cat, partId) => {
    const old = d.parts[cat];
    d.parts[cat] = partId;
    if (old && DATA.partById[old].price > 0) CS.Workshop.stock(s, old, true, d.condition);
    d.condition = U.clamp(d.condition + (DATA.partById[partId] && !DATA.partById[partId].used ? 6 : 2), 0, 100);
  };

  Dev.value = (s, d) => {
    const cond = 0.35 + (d.condition / 100) * 0.65;
    let v;
    if (d.kind === 'console') v = DATA.consoles[d.type].price * 0.55;
    else {
      v = 0;
      for (const id of Object.values(d.parts)) if (id) v += CS.Econ.partPrice(s, id) * (DATA.partById[id].used ? 0.55 : 0.5);
    }
    if (d.fault) v *= 0.6;
    return U.round50(v * cond);
  };

  Dev.sell = (s, id) => {
    const i = s.devices.findIndex((d) => d.id === id);
    if (i < 0) return { ok: false, msg: 'الجهاز مش موجود' };
    const d = s.devices[i];
    if (d.seat) return { ok: false, msg: 'فيه زبون قاعد عليه' };
    if (s.player.activity && s.player.activity.data && s.player.activity.data.deviceId === id) return { ok: false, msg: 'إنت شغال عليه دلوقتي' };
    if (s.workshop.jobs.some((j) => j.deviceId === id)) s.workshop.jobs = s.workshop.jobs.filter((j) => j.deviceId !== id);
    const value = Dev.value(s, d);
    s.devices.splice(i, 1);
    CS.Econ.earn(s, value, 'sell', 'بيع ' + d.name);
    return { ok: true, value };
  };

  Dev.slots = (s) => DATA.shopLevels[s.shop.level].slots;

  Dev.buyPreset = (s, presetId) => {
    if (s.devices.length >= Dev.slots(s)) return { ok: false, msg: 'مفيش مكان فاضي، كبّر المحل الأول' };
    const pre = DATA.presets.find((p) => p.id === presetId);
    const price = Dev.presetPrice(s, presetId);
    if (!CS.Econ.spend(s, price, 'devices', pre.name)) return { ok: false, msg: 'مفيش فلوس كفاية' };
    const d = Dev.makePC(s, pre.parts, Dev.nextName(s, 'pc'));
    if (pre.used) {
      d.condition = U.randInt(s, 62, 88);
      d.dust = U.randInt(s, 10, 45);
    }
    s.devices.push(d);
    Dev.afterAdd(s, d);
    return { ok: true, device: d };
  };
  Dev.presetPrice = (s, presetId) => {
    const pre = DATA.presets.find((p) => p.id === presetId);
    const m = s.world.market;
    const k = m.all * (1 + (m.ram - 1) * 0.25 + (m.gpu - 1) * 0.25);
    return U.round50(pre.price * k);
  };

  Dev.buyConsole = (s, type) => {
    if (s.devices.length >= Dev.slots(s)) return { ok: false, msg: 'مفيش مكان فاضي، كبّر المحل الأول' };
    const c = DATA.consoles[type];
    const price = U.round50(c.price * s.world.market.all);
    if (!CS.Econ.spend(s, price, 'devices', c.name)) return { ok: false, msg: 'مفيش فلوس كفاية' };
    const d = Dev.makeConsole(s, type, Dev.nextName(s, 'console'));
    if (c.used) { d.condition = U.randInt(s, 65, 85); d.dust = U.randInt(s, 10, 35); }
    s.devices.push(d);
    Dev.afterAdd(s, d);
    return { ok: true, device: d };
  };

  Dev.afterAdd = (s, d) => {
    CS.State.notify(s, '📦 ' + d.name + ' بقى على الأرض', 'good');
    if (s.devices.length >= 10) CS.State.achieve(s, 'ten');
  };

  Dev.setChair = (s, d, chair) => {
    const c = DATA.chairs[chair];
    if (!c || d.chair === chair) return { ok: false, msg: 'ده نفس الكرسي' };
    const refund = Math.round(DATA.chairs[d.chair].price * 0.3);
    if (!CS.Econ.spend(s, c.price - refund, 'upgrades', c.name)) return { ok: false, msg: 'مفيش فلوس كفاية' };
    d.chair = chair;
    return { ok: true };
  };

  CS.Devices = Dev;
})(typeof globalThis !== 'undefined' ? globalThis : window);
