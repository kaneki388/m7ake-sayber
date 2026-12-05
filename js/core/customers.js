/* الزباين: مين بييجي وإمتى، قعدتهم على الأجهزة، رضاهم، دفعهم، والشكك. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const U = CS.U;
  const DATA = CS.DATA;
  const Cal = CS.Cal;

  const C = {};
  const maxQueue = (s) => Math.max(3, Math.ceil(s.devices.length * 0.6));

  C.canServe = (s) => {
    if (!s.shop.open || CS.Events.powerDown(s)) return false;
    return CS.Life.playerAtShop(s) || CS.Life.employeeOnDuty(s);
  };

  C.waiting = (s) => s.customers.list.filter((c) => c.state === 'wait');
  C.playing = (s) => s.customers.list.filter((c) => c.state === 'play');
  C.get = (s, id) => s.customers.list.find((c) => c.id === id);

  /* ---------- الطلب ---------- */
  function timeFactor(day, tod) {
    const h = tod / 60;
    if (Cal.isRamadan(day)) {
      if (h < 2) return 1.1;
      if (h < 4) return 0.5;
      if (h < 12) return 0.08;
      if (h < 18) return 0.22;
      if (h < 19.5) return 0.1;
      return 1.25;
    }
    const free = Cal.isWeekend(day) || Cal.holidayName(day) || ['summer', 'midyear'].includes(Cal.school(day));
    if (h < 2) return 0.28;
    if (h < 7) return 0.03;
    if (h < 9) return 0.1;
    if (h < 11) return free ? 0.55 : 0.22;
    if (h < 13) return free ? 0.75 : 0.32;
    if (h < 15) return 0.75;
    if (h < 17) return 0.95;
    if (h < 20) return 1.0;
    if (h < 22) return 0.95;
    return 0.6;
  }

  C.demand = (s) => {
    const m = s.time.minute;
    const day = Cal.day(m);
    const tod = Cal.tod(m);
    const wd = Cal.info(day).wd;
    const Ev = CS.Events;
    let r = 3.6 * timeFactor(day, tod) * (0.55 + 0.115 * Math.min(18, s.devices.length));
    r *= 0.4 + s.reputation.score * 0.2;
    r *= DATA.difficulty[s.difficulty].demand;
    if (wd === 5 && tod >= 11 * 60 + 40 && tod < 13 * 60) r *= 0.25;
    if ((wd === 4 && tod >= 18 * 60) || (wd === 5 && tod >= 14 * 60)) r *= 1.2;
    if (Cal.eid(day)) r *= 1.7;
    if (Cal.school(day) === 'exams') r *= 0.8;
    const w = Cal.weather(s.seed, day).kind;
    if (w === 'rain') r *= 0.65;
    if (w === 'dust') r *= 0.8;
    if (CS.Engine.outdoor(s) >= 31) r *= s.shop.upgrades.ac ? 1.15 : 0.85;
    if (Ev.isActive(s, 'match')) r *= s.shop.upgrades.tv ? 0.9 : 0.5;
    if (Ev.isActive(s, 'competitor') && s.reputation.score < 4.2) r *= 0.78;
    if (Ev.isActive(s, 'tournament')) r *= 1.6;
    for (const mk of s.shop.marketing) if (mk.until > m) r *= 1 + mk.boost;
    if (s.shop.upgrades.sign) r *= 1.15;
    return r;
  };

  function typeWeights(s) {
    const m = s.time.minute;
    const day = Cal.day(m);
    const h = Cal.tod(m) / 60;
    const schoolNow = Cal.isSchoolHours(day, Cal.tod(m));
    const school = Cal.school(day);
    const night = h >= 22 || h < 3;
    const evening = h >= 17 && !night;
    const w = {
      school: schoolNow ? 0.8 : night ? 0.25 : evening ? 1.8 : 3.5,
      uni: night ? 3 : evening ? 3 : 1.6,
      worker: night ? 1.5 : evening ? 2.4 : h >= 15 ? 1.2 : 0.35,
      pro: 0.3 + (s.devices.some((d) => CS.Devices.category(d) === 'ultra') ? 0.9 : 0),
      trouble: 0.3
    };
    if (school === 'exams') w.school *= 0.45;
    if (Cal.eid(day)) w.school *= 2;
    return Object.entries(w);
  }

  /* أرخص سعر مناسب للعبة على كل الأجهزة (سواء فاضية أو لأ) */
  C.devicesFor = (s, gameId) => s.devices.filter((d) => CS.Devices.canRun(s, d, gameId));

  C.make = (s, typeId) => {
    const type = typeId || U.weighted(s, typeWeights(s));
    const T = DATA.customerTypes[type];
    const present = new Set(s.customers.list.map((c) => c.name));
    let regular = null;
    const regs = DATA.regulars.filter((r) => r.type === type && !present.has(r.name));
    if (regs.length && U.chance(s, 0.22)) regular = U.pick(s, regs);
    let name, face;
    if (regular) {
      name = regular.name;
      face = regular.face;
    } else {
      const female = (type === 'uni' || type === 'school' || type === 'pro') && U.chance(s, 0.18);
      const pool = (female ? DATA.names.f : DATA.names.m).filter((n) => !present.has(n));
      name = pool.length ? U.pick(s, pool) : 'زبون';
      const faces = T.faces;
      face = female ? faces[faces.length - 1] : faces[Math.floor(U.rand(s) * Math.max(1, faces.length - 1))];
      if (type === 'trouble') face = U.pick(s, faces);
    }
    const day = Cal.day(s.time.minute);
    const weights = Object.entries(T.games).map(([g, wt]) => {
      const game = DATA.gameById[g];
      if (game.releaseDay && day < game.releaseDay) return [g, 0];
      let k = wt;
      if (game.releaseDay && day < game.releaseDay + 25) k *= 2.2;
      if (!C.devicesFor(s, g).length) k *= 0.22;
      return [g, k];
    });
    let game = U.weighted(s, weights);
    if (regular && C.devicesFor(s, regular.fav).length && U.chance(s, 0.8)) game = regular.fav;
    return {
      id: U.nextId(s, 'c'),
      name, face, type, regular: !!regular, game,
      hours: U.pick(s, T.hours),
      arrived: s.time.minute,
      patience: Math.round(T.patience * U.randRange(s, 0.75, 1.2)),
      patienceMax: 0,
      state: 'wait', deviceId: null, played: 0, left: 0, scores: 0, samples: 0, tab: 0, items: [], pph: 0, mood: 0.8, issue: null
    };
  };

  function turnAway(s, c, why, repHit) {
    s.customers.lost++;
    s.today.lost++;
    CS.bus.emit('lost', { why: why || 'queue', game: c.game });
    if (repHit) CS.State.repAdd(s, -repHit);
    if (why) CS.State.log(s, c.face + ' ' + c.name + ': "' + U.pick(s, DATA.lines[why]) + '"', 'warn');
  }

  C.arrive = (s, c) => {
    const m = s.time.minute;
    const day = Cal.day(m);
    if (c.type === 'school' && Cal.isSchoolHours(day, Cal.tod(m))) {
      if (s.shop.policy.kidsSchool === 'refuse') {
        CS.State.log(s, '🏫 رجّعت ' + c.name + ' على المدرسة', 'info');
        CS.State.repAdd(s, 0.004);
        return false;
      }
      c.skipping = true;
    }
    const options = C.devicesFor(s, c.game);
    if (!options.length) {
      turnAway(s, c, 'nogame', 0.006);
      return false;
    }
    const cheapest = options.reduce((a, d) => {
      const r = CS.Devices.price(s, d) / CS.Devices.fair(d);
      return r < a ? r : a;
    }, 9);
    if (cheapest > 1.02) {
      const sens = DATA.customerTypes[c.type].sens;
      const p = U.clamp((cheapest - 1) * 1.7 * sens - (s.reputation.score - 3) * 0.09, 0, 0.97);
      if (U.chance(s, p)) {
        turnAway(s, c, 'price', 0.004);
        return false;
      }
    }
    /* لو الطابور طويل والأجهزة كلها مشغولة بيمشي من غير زعل */
    if (C.waiting(s).length >= maxQueue(s) || (C.waiting(s).length >= 2 && !C.bestDevice(s, c))) {
      turnAway(s, c, null, 0);
      return false;
    }
    c.patienceMax = c.patience;
    s.customers.list.push(c);
    CS.bus.emit('sound', { name: 'door' });
    return true;
  };

  C.maybeSpawn = (s) => {
    if (!C.canServe(s)) return;
    if (U.chance(s, C.demand(s) / 60)) C.arrive(s, C.make(s));
    if (s.shop.upgrades.printer) {
      const school = Cal.school(Cal.day(s.time.minute));
      const rate = (school === 'term' ? 0.9 : school === 'exams' ? 1.5 : 0.4) * Math.min(1, C.demand(s) / 2.4);
      if (U.chance(s, rate / 60)) C.printJob(s);
    }
    if (s.shop.upgrades.topup && s.shop.internet.active && U.chance(s, 0.55 / 60)) {
      const amt = U.randInt(s, 1, 3) * 5;
      CS.Econ.earn(s, amt, 'print', 'عمولة شحن', true);
    }
  };

  C.printJob = (s) => {
    const pages = U.randInt(s, 3, 28);
    if (s.shop.paper < pages) {
      s.customers.lost++;
      s.today.lost++;
      CS.State.log(s, '🖨️ زبون طباعة مشي، الورق خلص', 'warn');
      return;
    }
    s.shop.paper -= pages;
    const money = pages * 2;
    CS.Econ.earn(s, money, 'print', 'طباعة ' + pages + ' ورقة');
    CS.Econ.forcePay(s, Math.ceil(pages * 0.4), 'supplies', 'حبر طباعة');
    CS.State.log(s, '🖨️ طباعة ' + pages + ' ورقة: ' + U.money(money), 'good');
  };

  /* أحسن جهاز فاضي للزبون */
  C.bestDevice = (s, c) => {
    const free = s.devices.filter((d) => !d.seat && !d.fault && !C.isReserved(s, d) && CS.Devices.canRun(s, d, c.game));
    if (!free.length) return null;
    const score = (d) => {
      const q = CS.Devices.quality(d, c.game);
      const over = Math.max(0, CS.Devices.perf(d) - DATA.gameById[c.game].tier);
      const price = CS.Devices.price(s, d) / CS.Devices.fair(d);
      return q * 100 - over * 4 - price * 8 + DATA.chairs[d.chair].comfort * 2;
    };
    return free.sort((a, b) => score(b) - score(a))[0];
  };

  /* جهاز المعلّم شغال عليه (بيصلّحه أو بينضّفه) */
  C.isReserved = (s, d) => {
    const a = s.player.activity;
    return !!(a && a.data && a.data.deviceId === d.id);
  };

  C.seat = (s, custId, deviceId) => {
    const c = C.get(s, custId);
    const d = s.devices.find((x) => x.id === deviceId);
    if (!c || c.state !== 'wait') return { ok: false, msg: 'الزبون مشي' };
    if (!d) return { ok: false, msg: 'الجهاز مش موجود' };
    if (d.fault) return { ok: false, msg: d.name + ' عطلان' };
    if (d.seat) return { ok: false, msg: d.name + ' مشغول' };
    if (C.isReserved(s, d)) return { ok: false, msg: 'إنت شغال على ' + d.name + ' دلوقتي' };
    if (!CS.Devices.canRun(s, d, c.game)) return { ok: false, msg: DATA.gameById[c.game].name + ' مش شغالة على ' + d.name };
    if (!s.shop.open) return { ok: false, msg: 'المحل مقفول' };
    c.state = 'play';
    c.deviceId = d.id;
    c.left = Math.round(c.hours * 60);
    c.pph = CS.Devices.price(s, d);
    c.waited = s.time.minute - c.arrived;
    d.seat = c.id;
    CS.State.tut(s, 'seat');
    if (U.chance(s, DATA.customerTypes[c.type].snack * 0.55)) C.buySnack(s, c);
    return { ok: true };
  };

  C.autoSeat = (s) => {
    let n = 0;
    for (const c of C.waiting(s)) {
      const d = C.bestDevice(s, c);
      if (d && C.seat(s, c.id, d.id).ok) n++;
    }
    return n;
  };

  C.buySnack = (s, c) => {
    const B = s.shop.buffet;
    const hot = CS.Engine.outdoor(s) >= 28;
    const options = Object.entries(DATA.buffet)
      .filter(([id]) => B[id].stock > 0)
      .map(([id, b]) => {
        let w = b.want;
        if (b.cold) w *= (s.shop.upgrades.fridge ? 1.9 : 0.55) * (hot ? 1.5 : 1);
        if (id === 'tea' && !hot) w *= 1.4;
        const ratio = B[id].price / b.price;
        if (ratio > 1) w *= Math.max(0, 1 - (ratio - 1) * 1.8);
        else w *= 1 + (1 - ratio) * 0.5;
        return [id, w];
      });
    const total = options.reduce((a, [, w]) => a + w, 0);
    if (total <= 0 || !U.chance(s, U.clamp(total / 16, 0.15, 1))) return;
    const id = U.weighted(s, options);
    B[id].stock--;
    c.tab += B[id].price;
    c.items.push(id);
    if (B[id].stock === 0) CS.State.log(s, DATA.buffet[id].icon + ' ' + DATA.buffet[id].name + ' خلص من البوفيه', 'warn');
  };

  /* تقييم لحظي للتجربة من 0 لـ 1 ومعاه أكبر شكوى */
  C.evaluate = (s, c, d) => {
    const game = DATA.gameById[c.game];
    const temp = CS.Devices.temp(s, d, true);
    const q = CS.Devices.quality(d, c.game, temp > 86);
    const net = game.online ? CS.Engine.netQuality(s) : 1;
    const chair = DATA.chairs[d.chair].comfort;
    const inside = CS.Engine.insideTemp(s);
    const heat = U.clamp(1 - Math.max(0, inside - 28) * 0.11, 0, 1);
    const clean = s.shop.cleanliness / 100;
    let gear;
    if (d.kind === 'console') gear = d.type === 'new' ? 0.95 : 0.55;
    else {
      const mon = DATA.partById[d.parts.monitor];
      const per = DATA.partById[d.parts.periph];
      gear = ((mon ? mon.score : 1) / 4.6) * 0.6 + ((per ? per.score : 1) / 2) * 0.4;
    }
    const ratio = c.pph / CS.Devices.fair(d);
    const price = ratio <= 1 ? 1 + (1 - ratio) * 0.25 : Math.max(0, 1 - (ratio - 1) * 1.6);
    let v = 0.3 * q + 0.17 * net + 0.13 * chair + 0.11 * heat + 0.09 * clean + 0.08 * gear + 0.12 * price;
    if (q <= 0.55) v -= 0.13;
    if (net < 0.45 && game.online) v -= 0.16;
    if (DATA.customerTypes[c.type].picky) v -= (1 - q) * 0.2 + (1 - gear) * 0.08;
    if (d.condition < 40) v -= 0.07;
    if (CS.Life.playerAtShop(s) && s.player.mood < 25) v -= 0.05;
    if (CS.Events.isActive(s, 'tournament')) v += 0.06;
    const issues = [
      ['net', game.online ? 1 - net : 0],
      ['lag', 1 - q],
      ['hot', 1 - heat],
      ['dirty', Math.max(0, 0.55 - clean) * 1.8],
      ['price', Math.max(0, ratio - 1.05) * 2]
    ].sort((a, b) => b[1] - a[1]);
    return { v: U.clamp(v, 0, 1.05), issue: issues[0][1] > 0.35 ? issues[0][0] : null };
  };

  C.stars = (v) => U.clamp(((v - 0.4) / 0.52) * 4 + 1, 1, 5);

  C.minute = (s) => {
    const serving = C.canServe(s);
    for (const c of s.customers.list.slice()) {
      if (c.state === 'wait') {
        c.patience -= serving ? 1 : 3;
        if (c.patience <= 0) {
          C.remove(s, c);
          turnAway(s, c, 'wait', serving ? 0.01 : 0.004);
          if (serving) s.reputation.count++;
        }
        continue;
      }
      const d = s.devices.find((x) => x.id === c.deviceId);
      if (!d) { C.remove(s, c); continue; }
      c.played++;
      c.left--;
      if (c.played % 15 === 1) {
        const e = C.evaluate(s, c, d);
        c.scores += e.v;
        c.samples++;
        c.mood = e.v;
        c.issue = e.issue;
        if (e.issue && U.chance(s, 0.12)) CS.State.log(s, c.face + ' ' + c.name + ': "' + U.pick(s, DATA.lines[e.issue]) + '"', 'warn');
      }
      if (c.played % 30 === 0 && U.chance(s, DATA.customerTypes[c.type].snack * 0.28)) C.buySnack(s, c);
      if (c.left <= 0) C.endSession(s, c.id, 'done');
      else if (c.played === 31 && c.scores / c.samples < 0.48 && U.chance(s, 0.55)) C.endSession(s, c.id, 'early');
    }
    if (serving && (s.shop.policy.autoSeat || CS.Life.employeeOnDuty(s))) C.autoSeat(s);
  };

  C.remove = (s, c) => {
    const i = s.customers.list.indexOf(c);
    if (i >= 0) s.customers.list.splice(i, 1);
    if (c.deviceId) {
      const d = s.devices.find((x) => x.id === c.deviceId);
      if (d && d.seat === c.id) d.seat = null;
    }
  };

  /* reason: done | early | fault | power | closing | kicked */
  C.endSession = (s, custId, reason) => {
    const c = C.get(s, custId);
    if (!c || c.state !== 'play') return;
    const T = DATA.customerTypes[c.type];
    C.remove(s, c);
    /* لسه ملحقش يلعب: يمشي من غير حساب ولا تقييم */
    if (c.played < 3 && reason !== 'kicked') {
      CS.bus.emit('left', { name: c.name, face: c.face, total: 0, stars: null, reason, deviceId: c.deviceId });
      return;
    }
    const broken = reason === 'fault' || reason === 'power';
    let hours = Math.ceil(c.played / 15) * 0.25;
    if (!broken) hours = Math.max(c.played > 0 ? 0.5 : 0, hours);
    let play = Math.round(hours * c.pph * (broken ? 0.75 : 1));
    if (reason === 'kicked' && c.played < 5) play = 0;
    let total = play + c.tab;

    let v = c.samples ? c.scores / c.samples : 0.65;
    let stars = C.stars(v) + U.randRange(s, -0.3, 0.3);
    if (reason === 'early') stars -= 0.5;
    if (reason === 'fault') stars -= 1.1;
    if (reason === 'power') stars -= s.shop.upgrades.ups ? 0.3 : 0.9;
    if (reason === 'closing' && c.played < c.hours * 30) stars -= 0.5;
    if (reason === 'kicked') stars -= c.type === 'trouble' ? 0.2 : 1.4;
    if ((c.waited || 0) > 20) stars -= 0.3;

    let onCredit = false;
    if (total > 0 && (reason === 'done' || reason === 'closing') && U.chance(s, T.credit * (c.regular ? 1.5 : 1))) {
      const loyal = c.regular || (s.customers.loyalty[c.name] || 0) >= 2;
      const pol = s.shop.policy.credit;
      if (pol === 'all' || (pol === 'regulars' && loyal)) {
        onCredit = true;
        let debt = s.customers.debts.find((x) => x.name === c.name);
        if (!debt) {
          debt = { id: U.nextId(s, 'db'), name: c.name, face: c.face, amount: 0, day: Cal.day(s.time.minute), honesty: U.clamp(T.honesty + U.randRange(s, -0.2, 0.15), 0.05, 1), asked: -1 };
          s.customers.debts.push(debt);
        }
        debt.amount += total;
        CS.State.log(s, '📒 ' + c.name + ': "على الحساب يا معلّم" (' + U.money(total) + ')', 'warn');
        stars += 0.2;
      } else {
        CS.State.log(s, '📒 ' + c.name + ' طلب شكك ورفضت', 'info');
        stars -= 0.35;
      }
    }

    /* لو محدش في المحل ممكن الزبون يمشي من غير ما يدفع */
    if (!onCredit && total > 0 && reason === 'done' && !CS.Life.playerAtShop(s) && !CS.Life.employeeOnDuty(s) && s.shop.open && U.chance(s, c.regular ? 0.1 : 0.3)) {
      CS.State.notify(s, '🏃 ' + c.name + ' خلص ومشي من غير ما يدفع، ماكانش فيه حد', 'bad', 'error');
      total = 0;
      play = 0;
    }

    if (!onCredit && total > 0) {
      if (play) CS.Econ.earn(s, play, 'play', 'وقت لعب: ' + c.name);
      if (c.tab) CS.Econ.earn(s, c.tab, 'buffet', 'بوفيه: ' + c.name, true);
      if (stars >= 4.6 && U.chance(s, 0.1)) CS.Econ.earn(s, U.pick(s, [5, 10]), 'play', 'بقشيش من ' + c.name, true);
      CS.State.achieve(s, 'first');
    }

    stars = U.clamp(stars, 1, 5);
    CS.State.rate(s, stars);
    s.customers.served++;
    s.today.served++;
    s.customers.loyalty[c.name] = (s.customers.loyalty[c.name] || 0) + (stars >= 3 ? 1 : 0);
    s.shop.cleanliness = U.clamp(s.shop.cleanliness - (c.type === 'trouble' ? 1.6 : 0.5) - c.items.length * 0.4, 0, 100);
    if (s.customers.served >= 100) CS.State.achieve(s, 'c100');
    if (s.customers.served >= 1000) CS.State.achieve(s, 'c1000');
    if (c.skipping) s.world.kidsDuringSchool++;
    CS.bus.emit('left', { name: c.name, face: c.face, total, stars, reason, deviceId: c.deviceId, onCredit });
    if (stars >= 4.5 && U.chance(s, 0.08)) CS.State.log(s, c.face + ' ' + c.name + ': "' + U.pick(s, DATA.lines.happy) + '"', 'good');
  };

  /* قفل المحل: اللي بيلعب يدفع ويمشي واللي مستني يمشي */
  C.clearAll = (s, reason) => {
    for (const c of s.customers.list.slice()) {
      if (c.state === 'play') C.endSession(s, c.id, reason);
      else C.remove(s, c);
    }
  };

  /* ---------- الشكك ---------- */
  C.collect = (s, debtId) => {
    const debt = s.customers.debts.find((x) => x.id === debtId);
    if (!debt) return { ok: false, msg: 'مفيش دين' };
    const day = Cal.day(s.time.minute);
    if (debt.asked === day) return { ok: false, msg: 'طالبته النهارده خلاص، استنى لبكرة' };
    debt.asked = day;
    const p = U.clamp(debt.honesty * 0.75 + (s.player.friends > 70 ? 0.08 : 0), 0.05, 0.95);
    if (U.chance(s, p)) {
      C.settle(s, debt);
      return { ok: true, msg: debt.name + ' دفع ' + U.money(debt.amount) };
    }
    return { ok: false, msg: debt.name + ': "بكرة والله يا معلّم"' };
  };
  C.settle = (s, debt) => {
    CS.Econ.earn(s, debt.amount, 'debt', 'تحصيل شكك من ' + debt.name);
    s.customers.debts = s.customers.debts.filter((x) => x !== debt);
  };
  C.forgive = (s, debtId) => {
    const debt = s.customers.debts.find((x) => x.id === debtId);
    if (!debt) return { ok: false };
    s.customers.debts = s.customers.debts.filter((x) => x !== debt);
    CS.State.repAdd(s, Math.min(0.05, debt.amount / 2000));
    s.player.mood = U.clamp(s.player.mood + 2, 0, 100);
    return { ok: true, msg: 'سامحت ' + debt.name };
  };
  C.dailyDebts = (s, day) => {
    for (const debt of s.customers.debts.slice()) {
      if (U.chance(s, debt.honesty * 0.17)) {
        CS.State.log(s, '📒 ' + debt.name + ' جه سدّد ' + U.money(debt.amount), 'good');
        C.settle(s, debt);
      } else if (day - debt.day > 25 && debt.honesty < 0.45 && U.chance(s, 0.12)) {
        s.customers.debts = s.customers.debts.filter((x) => x !== debt);
        CS.State.notify(s, '🏃 ' + debt.name + ' اختفى ومعاه ' + U.money(debt.amount), 'bad');
      }
    }
  };

  CS.Customers = C;
})(typeof globalThis !== 'undefined' ? globalThis : window);
