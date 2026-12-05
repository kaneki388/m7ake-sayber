/* المحل: اختيار جهاز للزبون، تفاصيل كل جهاز، البوفيه، وأوامر المحل. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const { U, D, DATA, Cal, Devices: Dev, Customers: C, Engine: En, Life: L, Workshop: W, Events: Ev, Econ: E } = CS;
  const UI = CS.UI;
  const esc = U.esc;

  /* ---------- مساعدات ---------- */
  const hoursLabel = (h) => ({ 0.5: 'نص ساعة', 1: 'ساعة', 1.5: 'ساعة ونص', 2: 'ساعتين' }[h] || h + ' ساعات');
  const moodFace = (m) => (m >= 0.75 ? '😄' : m >= 0.58 ? '🙂' : m >= 0.45 ? '😕' : '😠');
  const quality = (q) =>
    q >= 1 ? ['ممتاز', 'good'] : q >= 0.85 ? ['كويس', 'good'] : q >= 0.55 ? ['بيقطّع', 'warn'] : q >= 0.25 ? ['تقيل جداً', 'bad'] : ['مش هتشتغل', 'bad'];
  const catName = (d) => DATA.categories[Dev.category(d)].name;

  UI.missingGames = (s) => {
    const day = Cal.day(s.time.minute);
    return DATA.games.filter((g) => (!g.releaseDay || day >= g.releaseDay) && g.pop >= 6 && !s.library.installed[g.id] && !s.library.downloads.some((x) => x.id === g.id));
  };
  UI.quality = quality;

  /* ---------- اختيار جهاز للزبون ---------- */
  UI.sheets.seat = (s, view, sh) => {
    const c = C.get(s, sh.id);
    if (!c || c.state !== 'wait') return null;
    const g = DATA.gameById[c.game];
    const rows = s.devices.map((d) => {
      let why = null;
      if (d.fault) why = 'عطلان';
      else if (d.seat) why = 'مشغول';
      else if (C.isReserved(s, d)) why = 'شغال عليه';
      else if (!g.platforms.includes(d.kind)) why = d.kind === 'console' ? 'مش على الكونسول' : 'للكونسول بس';
      else if (!s.library.installed[g.id]) why = 'اللعبة مش متثبتة';
      else if (!Dev.games(s, d).includes(g.id)) why = 'مفيش مساحة للعبة';
      else if (Dev.quality(d, g.id) < 0.25) why = 'أضعف من اللعبة';
      return { d, why, q: Dev.quality(d, g.id) };
    }).sort((a, b) => (a.why ? 1 : 0) - (b.why ? 1 : 0) || b.q - a.q || Dev.price(s, a.d) - Dev.price(s, b.d));
    const best = C.bestDevice(s, c);
    return {
      title: c.face + ' ' + esc(c.name),
      sub: g.icon + ' ' + g.name + ' · ' + hoursLabel(c.hours),
      body: '<ul class="pick-list">' + rows.map(({ d, why, q }) => {
        const [label, tone] = quality(q);
        return '<li data-key="' + d.id + '"><button type="button" class="pick' + (best && d.id === best.id ? ' best' : '') + '" data-act="seat" data-arg="' + c.id + '" data-arg2="' + d.id + '"' + (why ? ' disabled' : '') + '>' +
          '<span><b>' + esc(d.name) + '</b><small>' + catName(d) + ' · ' + DATA.chairs[d.chair].name + '</small></span>' +
          '<span class="pick-end"><b>' + U.money(Dev.price(s, d)) + '/س</b><small class="' + (why ? 'dim' : tone) + '">' + (why || label + (best && d.id === best.id ? ' · الأنسب' : '')) + '</small></span></button></li>';
      }).join('') + '</ul>'
    };
  };

  /* ---------- تفاصيل جهاز ---------- */
  function faultBlock(s, d) {
    const known = d.fault.known;
    let html = '<div class="alert bad"><b>' + (known ? DATA.faults[d.fault.id].name : 'الجهاز عطلان') + '</b><p>«' + esc(d.fault.symptom) + '»</p>';
    if (known) {
      const opts = W.options(s, { deviceId: d.id }, d.fault.id);
      const mins = W.repairMinutes(s, d.fault.id);
      html += opts.length
        ? '<div class="stack">' + opts.map((o) => D.btn('<span>' + esc(o.label) + '</span><small>' + (o.cost ? U.money(o.cost) : 'ببلاش') + ' · ' + U.duration(mins) + '</small>', 'fix', { arg: d.id, arg2: o.key, arg3: o.uid || '', cls: 'choice', disabled: !!s.player.activity })).join('') + '</div>'
        : '<p>مفيش قطعة متوافقة. جرّب تطوّر الجهاز من المتجر.</p>';
    } else {
      html += '<p>لازم تفحصه الأول عشان تعرف العيب فين.</p>' + D.btn('افحصه على ترابيزة الورشة', 'diagnose', { arg: d.id, cls: 'primary' });
    }
    return html + '</div>';
  }

  function upgradeBlock(s, d, view) {
    if (!view.upCat) return D.btn('⬆️ طوّر الجهاز', 'up-cat', { arg: 'gpu', cls: 'wide' });
    const cat = view.upCat;
    const cur = d.parts[cat];
    const oldPerf = Dev.perfOfParts(d.parts);
    const chips = '<div class="chips" role="tablist">' + DATA.catOrder.map((c) => '<button type="button" role="tab" aria-selected="' + (c === cat) + '" class="chip' + (c === cat ? ' on' : '') + '" data-act="up-cat" data-arg="' + c + '">' + DATA.cats[c] + '</button>').join('') + '</div>';
    const rows = DATA.parts.filter((p) => p.cat === cat && p.id !== cur && p.price > 0).map((p) => {
      const probs = Dev.upgradeProblems(d, cat, p.id);
      const parts = Object.assign({}, d.parts, { [cat]: p.id });
      const perf = Dev.perfOfParts(parts);
      const newCat = DATA.categories[Dev.category({ kind: 'pc', parts })].name;
      const change = Math.abs(perf - oldPerf) >= 0.05 ? '<small class="' + (perf > oldPerf ? 'good' : 'bad') + '">الأداء ' + oldPerf.toFixed(1) + ' ← ' + perf.toFixed(1) + (newCat !== catName(d) ? ' (' + newCat + ')' : '') + '</small>' : '';
      const inv = s.inventory.parts.find((x) => x.id === p.id);
      const busy = !!s.player.activity || !!d.seat || !!d.fault;
      return '<li class="up-row" data-key="up-' + p.id + '"><div><b>' + p.name + '</b>' + change + (probs.length ? '<small class="bad">' + probs[0] + '</small>' : '') + '</div><div class="row-actions">' +
        (inv ? D.btn('من المخزن', 'upgrade', { arg: d.id, arg2: p.id, arg3: inv.uid, cls: 'small primary', disabled: busy || probs.length > 0 }) : '') +
        D.btn(U.money(E.partPrice(s, p.id)), 'upgrade', { arg: d.id, arg2: p.id, cls: 'small', disabled: busy || probs.length > 0, aria: 'اشتري وركّب ' + p.name }) +
        '</div></li>';
    }).join('');
    return '<div class="upgrade">' + D.head('تطوير الجهاز', D.btn('قفل', 'up-cat', { arg: '', cls: 'small ghost' })) + chips +
      '<p class="note">دلوقتي: ' + (cur ? DATA.partById[cur].name : cat === 'gpu' ? 'كارت المعالج المدمج' : 'مفيش') + '</p>' +
      (rows ? '<ul class="rows">' + rows + '</ul>' : '<p class="note">مفيش قطع تانية في الفئة دي.</p>') +
      '<p class="note">القطعة القديمة بترجع المخزن. التركيب بياخد حوالي ' + U.duration(Math.round(25 * W.speed(s))) + '.</p></div>';
  }

  UI.sheets.device = (s, view, sh) => {
    const d = s.devices.find((x) => x.id === sh.id);
    if (!d) return null;
    const c = d.seat ? C.get(s, d.seat) : null;
    let status;
    if (d.fault) status = faultBlock(s, d);
    else if (c) {
      const g = DATA.gameById[c.game];
      status = '<div class="alert info"><b>' + c.face + ' ' + esc(c.name) + ' بيلعب ' + g.name + '</b>' +
        '<p>باقي ' + U.duration(c.left) + ' · الحساب لحد دلوقتي ' + U.money(Math.round((Math.ceil(c.played / 15) * 0.25) * c.pph) + c.tab) + ' · ' + moodFace(c.mood) +
        (c.issue ? ' «' + DATA.lines[c.issue][0] + '»' : '') + '</p>' + D.btn('قوّمه من على الجهاز', 'kick', { arg: c.id, cls: 'small danger' }) + '</div>';
    } else if (C.isReserved(s, d)) status = '<div class="alert info"><b>إنت شغال عليه دلوقتي</b></div>';
    else status = '<p class="note good">جاهز لأي زبون.</p>';

    const temp = Dev.temp(s, d, !!c);
    const meters = '<div class="meters">' +
      '<div class="meter"><span>الحالة</span>' + D.bar(d.condition, null, 'حالة الجهاز') + '<b>' + Math.round(d.condition) + '%</b></div>' +
      '<div class="meter"><span>التراب</span>' + D.bar(d.dust, d.dust > 60 ? 'bad' : d.dust > 35 ? 'warn' : 'good', 'نسبة التراب') + '<b>' + Math.round(d.dust) + '%</b></div>' +
      '<div class="meter"><span>الحرارة ' + (c ? 'دلوقتي' : 'وهو فاضي') + '</span>' + D.bar(U.clamp(temp, 0, 100), temp > 86 ? 'bad' : temp > 75 ? 'warn' : 'good', 'حرارة الجهاز') + '<b>' + temp + '°</b></div></div>';

    const installed = Dev.games(s, d);
    const games = DATA.games.filter((g) => g.platforms.includes(d.kind) && (installed.includes(g.id)));
    const gamesHtml = '<div class="game-tags">' + (games.length ? games.map((g) => {
      const [label, tone] = quality(Dev.quality(d, g.id));
      return '<span class="tag ' + tone + '">' + g.icon + ' ' + g.name + ' <small>' + label + '</small></span>';
    }).join('') : '<span class="note">مفيش ألعاب. ثبّت من تطبيق الألعاب.</span>') + '</div>';

    let specs = '';
    if (d.kind === 'console') {
      const k = DATA.consoles[d.type];
      specs = '<dl class="specs"><dt>النوع</dt><dd>' + k.name + '</dd><dt>التخزين</dt><dd>' + k.storage + ' جيجا</dd></dl>';
    } else {
      specs = '<dl class="specs">' + DATA.catOrder.map((cat) => {
        const id = d.parts[cat];
        const p = id ? DATA.partById[id] : null;
        const none = cat === 'gpu' && d.parts.cpu && DATA.partById[d.parts.cpu].igpu ? 'مدمج في المعالج' : '—';
        return '<dt>' + DATA.cats[cat] + '</dt><dd>' + (p ? p.name : none) + '</dd>';
      }).join('') + '</dl>';
    }

    const chairs = '<div class="segmented" role="group" aria-label="الكرسي">' + Object.entries(DATA.chairs).map(([id, ch]) => {
      const cost = ch.price - Math.round(DATA.chairs[d.chair].price * 0.3);
      return D.btn('<span>' + ch.name + '</span><small>' + (id === d.chair ? 'الحالي' : U.money(cost)) + '</small>', 'chair', { arg: d.id, arg2: id, cls: 'seg' + (id === d.chair ? ' on' : ''), pressed: id === d.chair });
    }).join('') + '</div>';

    const cleanBtn = D.btn('🧽 نضّف الجهاز <small>' + U.duration(s.shop.tools.blower ? 10 : 25) + '</small>', 'clean-device', { arg: d.id, cls: 'wide', disabled: !!s.player.activity || !!d.seat || d.dust < 4 });

    return {
      title: esc(d.name),
      sub: catName(d) + ' · الساعة بـ ' + U.money(Dev.price(s, d)),
      body: status + meters + cleanBtn +
        '<h3>الألعاب المتاحة عليه</h3>' + gamesHtml +
        '<h3>المواصفات</h3>' + specs +
        (d.kind === 'pc' ? upgradeBlock(s, d, view) : '') +
        '<h3>الكرسي</h3>' + chairs +
        '<div class="sheet-foot">' + D.btn('بيع الجهاز بـ ' + U.money(Dev.value(s, d)), 'sell-device', { arg: d.id, cls: 'ghost danger', disabled: !!d.seat }) + '</div>'
    };
  };

  /* ---------- البوفيه ---------- */
  UI.sheets.buffet = (s) => {
    const rows = Object.entries(DATA.buffet).map(([id, item]) => {
      const b = s.shop.buffet[id];
      const cost = En.restockPrice(s, id);
      const unit = cost / item.pack;
      const profit = b.price - unit;
      const pricey = b.price > item.price * 1.2;
      return '<li class="buffet-row" data-key="b-' + id + '">' +
        '<span class="b-icon" aria-hidden="true">' + item.icon + '</span>' +
        '<div class="b-info"><b>' + item.name + '</b><small class="' + (b.stock <= 2 && b.carried ? 'bad' : '') + '">' + (b.stock ? 'عندك ' + b.stock : b.carried ? 'خلصان' : 'لسه ماجبتوش') + '</small>' +
        '<small class="' + (profit <= 0 ? 'bad' : pricey ? 'warn' : '') + '">' + (profit <= 0 ? 'بتبيع بخسارة' : pricey ? 'السعر غالي' : 'مكسبك ' + profit.toFixed(1) + ' ج') + '</small></div>' +
        D.stepper(b.price + ' ج', 'bprice', id, item.price > 25 ? 5 : 1, 'سعر ' + item.name) +
        D.btn('هات ' + item.pack + '<small>' + U.money(cost) + '</small>', 'restock', { arg: id, cls: 'small two-line', disabled: !E.canPay(s, cost) }) +
        '</li>';
    }).join('');
    const mine = ['tea', 'coffee', 'energy', 'indomie'].map((id) => {
      const a = DATA.activities[id];
      const why = L.check(s, id);
      return D.btn('<span>' + a.icon + ' ' + a.name.replace(' من البوفيه', '') + '</span><small>' + (why ? 'خلص' : 'عندك ' + s.shop.buffet[a.stock].stock) + '</small>', 'activity', { arg: id, cls: 'tile', disabled: !!why || !!s.player.activity });
    }).join('');
    return {
      title: '🥤 البوفيه',
      sub: 'الزبون بيشتري وهو قاعد، فخلّي الرفوف مليانة',
      body: '<h3>خد حاجة لنفسك</h3><div class="mine">' + mine + '</div><h3>البضاعة وأسعار البيع</h3><ul class="rows">' + rows + '</ul>' +
        (s.shop.upgrades.fridge ? '' : '<p class="note">تلاجة العرض من المتجر بتضاعف بيع الساقع.</p>') +
        (s.shop.upgrades.printer ? '<div class="alert info"><b>🖨️ ورق الطباعة: ' + s.shop.paper + ' ورقة</b>' + D.btn('هات رزمة ' + En.PAPER.sheets + ' ورقة (' + U.money(En.PAPER.price) + ')', 'paper', { cls: 'small' }) + '</div>' : '')
    };
  };

  /* ---------- أوامر المحل ---------- */
  const A = UI.actions;
  A['open-shop'] = () => { if (UI.result(En.open(UI.s))) UI.resume(); };
  A['close-shop'] = () => {
    const s = UI.s;
    const n = C.playing(s).length;
    if (!n) return UI.result(En.close(s, 'owner'));
    UI.confirm({
      title: 'تقفل المحل؟',
      text: n === 1 ? 'فيه زبون بيلعب. هيدفع وقته ويمشي.' : 'فيه ' + n + ' زباين بيلعبوا. هيدفعوا وقتهم ويمشوا.',
      yes: 'اقفل', onYes: () => UI.result(En.close(UI.s, 'owner'))
    });
  };
  A['clean-shop'] = () => { if (UI.result(L.cleanShop(UI.s))) { UI.closeAll(); UI.resume(); } };
  A.paper = () => UI.result(En.buyPaper(UI.s), 'اشتريت رزمة ورق');
  A.buffet = () => UI.openSheet({ type: 'buffet' });
  A.restock = (id) => UI.result(En.restock(UI.s, id));
  A.bprice = (id, delta) => {
    const b = UI.s.shop.buffet[id];
    b.price = U.clamp(b.price + Number(delta), 1, 500);
    UI.changed();
  };
  A['seat-best'] = (custId) => {
    const s = UI.s;
    const c = C.get(s, custId);
    if (!c) return UI.result({ ok: false, msg: 'الزبون مشي' });
    const d = C.bestDevice(s, c);
    if (!d) return UI.result({ ok: false, msg: 'مفيش جهاز فاضي يشغّل اللعبة دي' });
    if (UI.result(C.seat(s, custId, d.id))) UI.resume();
  };
  A['seat-all'] = () => {
    const n = C.autoSeat(UI.s);
    UI.result(n ? { ok: true, msg: n === 1 ? 'قعّدت زبون' : 'قعّدت ' + n + ' زباين' } : { ok: false, msg: 'مفيش أجهزة فاضية مناسبة' });
  };
  A['seat-pick'] = (custId) => UI.openSheet({ type: 'seat', id: custId });
  A.seat = (custId, devId) => {
    if (UI.result(C.seat(UI.s, custId, devId))) { UI.closeSheet(); UI.resume(); }
  };
  A.kick = (custId) => {
    const c = C.get(UI.s, custId);
    if (!c) return;
    UI.confirm({
      title: 'تقوّم ' + c.name + '؟', text: 'لو من غير سبب، هيزعل وسمعتك هتتأثر.', yes: 'قوّمه',
      onYes: () => { C.endSession(UI.s, custId, 'kicked'); UI.changed(); }
    });
  };
  A.device = (id) => { UI.view.upCat = null; UI.openSheet({ type: 'device', id }); };
  A.diagnose = (devId) => {
    const j = W.ownJob(UI.s, devId);
    if (j) UI.openPanel('workshop', { job: j.id, diag: null, wtab: 'repair', build: null });
  };
  A.fix = (devId, key, uid) => {
    const s = UI.s;
    const d = s.devices.find((x) => x.id === devId);
    if (!d || !d.fault) return;
    const j = W.ownJob(s, devId);
    if (UI.result(W.repair(s, j.id, d.fault.id, key, uid || undefined))) { UI.closeAll(); UI.resume(); }
  };
  A['clean-device'] = (id) => { if (UI.result(L.cleanDevice(UI.s, id))) { UI.closeAll(); UI.resume(); } };
  A['up-cat'] = (cat) => { UI.view.upCat = cat || null; UI.changed(true); };
  A.upgrade = (devId, partId, uid) => {
    const cat = DATA.partById[partId].cat;
    if (UI.result(L.upgradeDevice(UI.s, devId, cat, partId, uid || undefined))) { UI.closeAll(); UI.resume(); }
  };
  A.chair = (devId, chair) => {
    const d = UI.s.devices.find((x) => x.id === devId);
    if (d && d.chair !== chair) UI.result(Dev.setChair(UI.s, d, chair), 'غيّرت الكرسي');
  };
  A['sell-device'] = (id) => {
    const d = UI.s.devices.find((x) => x.id === id);
    if (!d) return;
    UI.confirm({
      title: 'تبيع ' + d.name + '؟', text: 'هتقبض ' + U.money(Dev.value(UI.s, d)) + ' ومش هينفع ترجّعه.', yes: 'بيع', tone: 'danger',
      onYes: () => { const r = Dev.sell(UI.s, id); if (UI.result(r, 'اتباع بـ ' + U.money(r.value || 0))) UI.closeSheet(); }
    });
  };
})(window);
