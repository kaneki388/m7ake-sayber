/* الكمبيوتر الوهمي «نظام المعلّم»: سطح مكتب وتطبيقات لإدارة المحل والفلوس والألعاب. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const { U, D, DATA, Cal, Devices: Dev, Customers: C, Engine: En, Life: L, Workshop: W, Events: Ev, Econ: E } = CS;
  const UI = CS.UI;
  const esc = U.esc;

  const day = (s) => Cal.day(s.time.minute);
  const stamp = (t) => (Cal.day(t) === day(UI.s) ? 'النهارده' : Cal.info(Cal.day(t)).short) + ' · ' + Cal.timeLabel(Cal.tod(t));
  const sumCats = (o) => Object.entries(o).reduce((a, [k, v]) => a + (k === 'loan' || k === 'gam3eya' ? 0 : v), 0);
  const row = (key, main, side, cls) => '<li class="row ' + (cls || '') + '" data-key="' + key + '"><div>' + main + '</div>' + (side ? '<div class="row-actions">' + side + '</div>' : '') + '</li>';
  const tabsFor = (app, list, cur) => '<div class="tabs sub" role="tablist">' + list.map(([id, label, badge]) =>
    '<button type="button" role="tab" aria-selected="' + (id === cur) + '" class="tab' + (id === cur ? ' on' : '') + '" data-act="subtab" data-arg="' + app + '" data-arg2="' + id + '">' + label + (badge ? '<em class="badge">' + badge + '</em>' : '') + '</button>').join('') + '</div>';
  const sub = (view, app, def) => view.appTab[app] || def;

  UI.urgentBills = (s) => E.unpaid(s).filter((b) => b.due - day(s) <= 2).length;
  UI.unread = (s) => s.inbox.filter((m) => !m.read).length;

  /* ---------- المتجر ---------- */
  function specText(p) {
    switch (p.cat) {
      case 'cpu': return 'سوكت ' + p.socket + ' · قوة ' + p.score + (p.igpu >= 1.5 ? ' · كارت مدمج حلو' : p.igpu ? ' · كارت مدمج بسيط' : ' · من غير كارت مدمج') + ' · ' + p.watts + ' وات';
      case 'mb': return 'سوكت ' + p.socket + ' · رام ' + p.ram + ' · ' + p.form;
      case 'ram': return p.gb + ' جيجا ' + p.type;
      case 'gpu': return 'قوة ' + p.score + ' · بيسحب ' + p.watts + ' وات';
      case 'storage': return p.gb + ' جيجا · ' + (p.speed === 1 ? 'هارد بطيء' : p.speed === 3 ? 'SSD' : 'NVMe سريع');
      case 'psu': return p.watts + ' وات · ' + (p.quality < 0.6 ? 'من غير ضمان، ممكن يحرق' : 'معتمد وآمن');
      case 'case': return 'تقبل لوحات ' + p.forms.join(' و') + (p.airflow > 1 ? ' · تهوية أحسن' : '');
      case 'cooler': return 'لحد ' + p.tdp + ' وات' + (p.cooling ? ' · بيقلّل الحرارة ' + p.cooling + '°' : '');
      case 'monitor': return p.score > 4 ? 'سريعة للألعاب' : p.score > 2 ? 'كويسة' : 'قديمة وصغيرة';
      default: return p.score > 1 ? 'اللاعيبة بتحبها' : 'عادية';
    }
  }

  function storeDevices(s) {
    const free = Dev.slots(s) - s.devices.length;
    const card = (key, icon, name, note, specs, meta, price, act, arg) =>
      '<article class="product" data-key="' + key + '"><div class="product-top"><span class="product-icon" aria-hidden="true">' + icon + '</span><div><b>' + name + '</b><small>' + note + '</small></div></div>' +
      (specs.length ? '<ul class="spec-list">' + specs.map((x) => '<li>' + x + '</li>').join('') + '</ul>' : '') +
      '<div class="product-foot"><small>' + meta + '</small>' + D.btn('اشتري ' + U.money(price), act, { arg, cls: 'primary', disabled: free <= 0 || !E.canPay(s, price) }) + '</div></article>';
    const pcs = DATA.presets.map((p) => {
      const cat = Dev.category({ kind: 'pc', parts: p.parts });
      const specs = ['cpu', 'ram', 'gpu', 'storage'].map((c) => (p.parts[c] ? DATA.partById[p.parts[c]].name : null)).filter(Boolean);
      return card(p.id, '🖥️', p.name, p.note + (p.used ? ' · حالته على قدّها' : ''), specs, 'فئة ' + DATA.categories[cat].name + ' · ' + U.money(s.shop.prices[cat]) + '/س', Dev.presetPrice(s, p.id), 'buy-preset', p.id);
    }).join('');
    const cons = Object.values(DATA.consoles).map((c) => {
      const cat = c.id === 'new' ? 'console_new' : 'console';
      return card('con-' + c.id, '🎮', c.name, c.used ? 'مستعمل' : 'جديد بالضمان', ['تخزين ' + c.storage + ' جيجا'], 'فئة ' + DATA.categories[cat].name + ' · ' + U.money(s.shop.prices[cat]) + '/س', U.round50(c.price * s.world.market.all), 'buy-console', c.id);
    }).join('');
    return '<p class="note' + (free <= 0 ? ' warn' : '') + '">' + (free > 0 ? 'فاضي عندك ' + free + ' مكان. تقدر كمان تجمّع جهاز بنفسك من «المجمّع».' : 'المحل مليان. كبّره من «إدارة المحل» عشان تحط أجهزة تانية.') + '</p>' +
      '<div class="products">' + pcs + cons + '</div>';
  }

  function storeParts(s, view) {
    const cat = view.appTab.partCat || 'gpu';
    const chips = '<div class="chips">' + DATA.catOrder.map((c) => '<button type="button" class="chip' + (c === cat ? ' on' : '') + '" aria-pressed="' + (c === cat) + '" data-act="subtab" data-arg="partCat" data-arg2="' + c + '">' + DATA.cats[c] + '</button>').join('') + '</div>';
    const rows = DATA.parts.filter((p) => p.cat === cat && p.price > 0).map((p) => {
      const have = s.inventory.parts.filter((x) => x.id === p.id).length;
      return row(p.id, '<b>' + p.name + '</b><small>' + specText(p) + (have ? ' · عندك ' + have : '') + '</small>',
        D.btn((p.used ? 'مستعمل ' : 'جديد ') + U.money(E.partPrice(s, p.id)), 'buy-part', { arg: p.id, arg2: '', cls: 'small', disabled: !E.canPay(s, E.partPrice(s, p.id)) }) +
        (p.used ? '' : D.btn('مستعمل ' + U.money(E.usedPartPrice(s, p.id)), 'buy-part', { arg: p.id, arg2: '1', cls: 'small ghost', disabled: !E.canPay(s, E.usedPartPrice(s, p.id)) })));
    }).join('');
    return chips + '<ul class="rows">' + rows + '</ul><p class="note">القطع بتروح المخزن. ركّبها في جهاز من شاشة المحل، أو استخدمها في الورشة.</p>';
  }

  function storeUpgrades(s) {
    return '<ul class="rows">' + Object.entries(DATA.upgrades).map(([id, u]) => {
      const have = Number(s.shop.upgrades[id]) || 0;
      const full = have >= (u.max || 1);
      return row(id, '<b>' + u.icon + ' ' + u.name + (u.max > 1 && have ? ' (عندك ' + have + ')' : '') + '</b><small>' + u.desc + '</small>',
        full ? '<span class="tag good">متركّب</span>' : D.btn(U.money(En.upgradePrice(s, id)), 'buy-upgrade', { arg: id, cls: 'small primary', disabled: !E.canPay(s, En.upgradePrice(s, id)) }));
    }).join('') + '</ul>';
  }

  function storeSupplies(s) {
    return '<ul class="rows">' +
      Object.entries(DATA.consumables).map(([id, c]) => row('s-' + id, '<b>' + c.name + '</b><small>عندك ' + (s.inventory.use[id] || 0) + '</small>', D.btn(U.money(E.usePrice(s, id)), 'buy-use', { arg: id, cls: 'small', disabled: !E.canPay(s, E.usePrice(s, id)) }))).join('') +
      row('paper', '<b>🖨️ رزمة ورق (' + En.PAPER.sheets + ')</b><small>عندك ' + s.shop.paper + ' ورقة' + (s.shop.upgrades.printer ? '' : ' · محتاج ماكينة طباعة الأول') + '</small>', D.btn(U.money(En.PAPER.price), 'paper', { cls: 'small', disabled: !s.shop.upgrades.printer || !E.canPay(s, En.PAPER.price) })) +
      row('buffet', '<b>🥤 بضاعة البوفيه</b><small>الكراتين وأسعار البيع</small>', D.btn('افتح البوفيه', 'buffet', { cls: 'small' })) +
      '</ul>';
  }

  /* ---------- المحفظة ---------- */
  function walletBills(s) {
    const d = day(s);
    const bills = E.unpaid(s).slice().sort((a, b) => a.due - b.due);
    const rows = bills.map((b) => {
      const left = b.due - d;
      const when = left < 0 ? '<span class="bad">متأخرة ' + U.count(-left, 'day') + '</span>' : left === 0 ? '<span class="warn">آخر ميعاد النهارده</span>' : 'لحد ' + Cal.info(b.due).label;
      return row(b.id, '<b>' + esc(b.name) + '</b><small>' + when + '</small>', '<strong>' + U.money(b.amount) + '</strong>' + D.btn('ادفع', 'pay-bill', { arg: b.id, cls: 'small primary', disabled: !E.canPay(s, b.amount) }));
    }).join('');
    const kwh = s.shop.kwhMonth;
    const est = (E.electricityCost(kwh) + DATA.electricityFee) * DATA.difficulty[s.difficulty].bills;
    return (rows ? '<ul class="rows">' + rows + '</ul>' + (bills.length > 1 ? D.btn('ادفع اللي تقدر عليه', 'pay-all', { cls: 'wide' }) : '') : D.empty('مفيش فواتير عليك دلوقتي 👌')) +
      '<div class="alert info"><b>⚡ عدّاد الشهر ده: ' + Math.round(kwh) + ' ك.و.س</b><p>الفاتورة لحد دلوقتي حوالي ' + U.money(kwh > 0.5 ? est : 0) + ' (تعريفة تجاري بالشرائح). الإيجار والكهربا والنت بينزلوا أول كل شهر.</p></div>' +
      '<p class="note">لو الإيجار اتأخر شهر المحل بيتقفل، ولو الكهربا اتأخرت 12 يوم العدّاد بيتشال.</p>';
  }

  function walletLoans(s, view) {
    const loans = s.money.loans.map((l) => row(l.id, '<b>' + l.name + '</b><small>فاضل ' + U.money(l.left) + ' من ' + U.money(l.total) + (l.kind === 'finance' ? ' · قسط شهري ' + U.money(l.monthly) : ' · ' + (day(s) > l.due ? '<span class="bad">فات ميعادها</span>' : 'لحد ' + Cal.info(l.due).short)) + '</small>' + D.bar(((l.total - l.left) / l.total) * 100, 'good', 'اللي اتسدد'),
      [500, 2000].filter((a) => a < l.left).map((a) => D.btn(U.money(a), 'pay-loan', { arg: l.id, arg2: a, cls: 'small ghost', disabled: !E.canPay(s, a) })).join('') +
      D.btn('سدّد الكل', 'pay-loan', { arg: l.id, arg2: l.left, cls: 'small primary', disabled: !E.canPay(s, l.left) }), 'tall')).join('');
    const f = E.FINANCE;
    const g = s.money.gam3eya;
    let gam;
    if (g) {
      gam = '<div class="alert info"><b>🤝 الجمعية: دفعت ' + g.month + ' من ' + g.months + ' شهور</b><p>القسط ' + U.money(g.monthly) + ' في الشهر. ' + (g.got ? 'قبضت دورك خلاص.' : 'هتقبض ' + U.money(g.monthly * g.months) + ' في الشهر رقم ' + g.turn + '.') + '</p></div>';
    } else {
      const turn = view.gamTurn || 5;
      gam = '<div class="alert"><b>🤝 جمعية الحتة</b><p>' + U.money(E.GAM3EYA.monthly) + ' كل شهر لمدة ' + E.GAM3EYA.months + ' شهور، وتقبض ' + U.money(E.GAM3EYA.monthly * E.GAM3EYA.months) + ' في دورك.</p>' +
        '<label class="inline">دورك في الشهر <select data-change="gam-turn">' + [2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => '<option value="' + n + '"' + (n === turn ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
        D.btn('ادخل الجمعية وادفع أول قسط', 'gam-join', { cls: 'small primary', disabled: !E.canPay(s, E.GAM3EYA.monthly) }) + '</div>';
    }
    return (loans ? D.head('اللي عليك') + '<ul class="rows">' + loans + '</ul>' : '<p class="note good">مفيش سلف عليك.</p>') +
      D.head('لو محتاج سيولة') + gam +
      (s.money.loans.some((l) => l.kind === 'finance') ? '' : '<div class="alert"><b>🏦 قرض المشروعات الصغيرة</b><p>تاخد ' + U.money(f.amount) + ' دلوقتي وترجّع ' + U.money(f.total) + ' على ' + f.months + ' أقساط شهرية.</p>' + D.btn('قدّم على القرض', 'finance', { cls: 'small' }) + '</div>');
  }

  function walletDebts(s) {
    const d = day(s);
    const rows = s.customers.debts.map((x) => row(x.id, '<b>' + x.face + ' ' + esc(x.name) + '</b><small>عليه ' + U.money(x.amount) + ' من ' + (d - x.day <= 0 ? 'النهارده' : U.count(d - x.day, 'day')) + '</small>',
      D.btn('طالبه', 'collect', { arg: x.id, cls: 'small primary', disabled: x.asked === d }) + D.btn('سامحه', 'forgive', { arg: x.id, cls: 'small ghost' }))).join('');
    const pol = { none: 'ممنوع الشكك', regulars: 'للزباين الدايمين بس', all: 'لأي حد' }[s.shop.policy.credit];
    return (rows ? '<ul class="rows">' + rows + '</ul>' : D.empty('محدش عليه حاجة. دفتر الشكك فاضي.')) +
      '<p class="note">سياسة الشكك دلوقتي: <b>' + pol + '</b>. ' + D.btn('غيّرها', 'app', { arg: 'manage', arg2: 'policy', cls: 'small ghost' }) + '</p>';
  }

  function walletLedger(s) {
    const rows = s.money.ledger.slice(0, 60).map((x, i) => '<li class="ledger-row" data-key="l' + (s.money.ledger.length - i) + '"><div><b>' + esc(x.note) + '</b><small>' + stamp(x.t) + ' · ' + (E.CATS[x.cat] || x.cat) + '</small></div><strong class="' + (x.amount > 0 ? 'good' : 'bad') + '">' + U.signed(x.amount) + '</strong></li>').join('');
    return rows ? '<ul class="rows">' + rows + '</ul>' : D.empty('لسه مفيش حركة فلوس.');
  }

  /* ---------- إدارة المحل ---------- */
  function managePrices(s) {
    return '<p class="note">سعر الساعة لكل فئة. الأغلى من المعتاد بيطفّش الزباين، خصوصاً التلاميذ.</p><ul class="rows">' + Object.entries(DATA.categories).map(([id, c]) => {
      const count = s.devices.filter((d) => Dev.category(d) === id).length;
      const price = s.shop.prices[id];
      const r = price / c.fair;
      const [label, tone] = r < 0.85 ? ['رخيص أوي', 'warn'] : r <= 1.02 ? ['سعر مناسب', 'good'] : r <= 1.22 ? ['غالي شوية', 'warn'] : ['غالي، الزباين هتمشي', 'bad'];
      return row('pr-' + id, '<b>' + c.name + '</b><small>' + (count ? 'عندك ' + count : 'مش عندك') + ' · المعتاد ' + c.fair + ' ج · <span class="' + tone + '">' + label + '</span></small>', D.stepper(price + ' ج', 'price', id, 5, 'سعر ' + c.name));
    }).join('') + '</ul>';
  }

  function seg(s, key, options) {
    return '<div class="segmented" role="group">' + options.map(([v, label]) => D.btn(label, 'policy-set', { arg: key, arg2: v, cls: 'seg' + (s.shop.policy[key] === v ? ' on' : ''), pressed: s.shop.policy[key] === v })).join('') + '</div>';
  }

  function managePolicy(s) {
    const p = s.shop.policy;
    return D.toggle(p.autoSeat, 'policy', 'تقعيد تلقائي', 'الزبون ياخد أنسب جهاز فاضي من غير ما تدخّل', 'autoSeat') +
      D.toggle(p.autoClose, 'policy', 'اقفل في الميعاد الرسمي', 'يحميك من غرامات التأخير', 'autoClose') +
      D.toggle(p.empOpens, 'policy', 'الموظف يفتح المحل', 'أول ما ورديته تبدأ', 'empOpens') +
      D.toggle(p.empRestock, 'policy', 'الموظف يجيب بضاعة', 'لما صنف في البوفيه يقرب يخلص', 'empRestock') +
      '<h3>الشكك</h3>' + seg(s, 'credit', [['none', 'ممنوع'], ['regulars', 'للدايمين'], ['all', 'لأي حد']]) +
      '<h3>التلاميذ وقت المدرسة</h3>' + seg(s, 'kidsSchool', [['allow', 'يدخلوا'], ['refuse', 'يرجعوا المدرسة']]) +
      '<p class="note">لو سبتهم يزوّغوا كتير الأهالي هتشتكي.</p>';
  }

  function manageNet(s) {
    const net = s.shop.internet;
    const plan = DATA.internet[net.plan];
    const total = plan.quota + net.extra;
    const left = En.quotaLeft(s);
    const q = En.netQuality(s);
    const state = !net.active ? ['النت مفصول عشان الاشتراك متدفعش', 'bad'] : Ev.isActive(s, 'netdown') ? ['النت واقع في المنطقة', 'bad'] : left <= 0 ? ['الباقة خلصت والسرعة بقت سلحفة', 'bad'] : q >= 0.85 ? ['البنج ممتاز', 'good'] : q >= 0.6 ? ['البنج كويس', 'good'] : ['النت زحمة على عدد اللاعيبة', 'warn'];
    return '<div class="alert ' + (state[1] === 'good' ? 'info' : state[1]) + '"><b>' + plan.name + '</b><p class="' + state[1] + '">' + state[0] + '</p>' + D.bar((Math.max(0, left) / total) * 100, left < total * 0.15 ? 'bad' : left < total * 0.35 ? 'warn' : 'good', 'المتبقي من الباقة') +
      '<p>فاضل ' + Math.max(0, Math.round(left)) + ' جيجا من ' + total + '. الباقة بتتجدد أول الشهر.</p>' + D.btn('اشتري ' + DATA.quotaTopup.gb + ' جيجا (' + U.money(DATA.quotaTopup.price) + ')', 'topup', { cls: 'small', disabled: !net.active || !E.canPay(s, DATA.quotaTopup.price) }) + '</div>' +
      D.head('الباقات') + '<ul class="rows">' + Object.entries(DATA.internet).map(([id, p]) =>
        row(id, '<b>' + p.name + '</b><small>' + U.money(p.price) + ' في الشهر</small>', id === net.plan ? '<span class="tag good">باقتك</span>' : D.btn('اختارها', 'set-plan', { arg: id, cls: 'small' }))).join('') + '</ul>' +
      '<p class="note">الترقية في نص الشهر بتدفع فيها فرق الأيام الباقية. الراوتر القوي من المتجر بيحسّن البنج.</p>';
  }

  function manageAds(s) {
    const m = s.time.minute;
    const rows = Object.entries(Ev.MARKETING).map(([id, k]) => {
      const on = s.shop.marketing.find((x) => x.type === id && x.until > m);
      return row(id, '<b>' + k.name + '</b><small>زباين أكتر ' + Math.round(k.boost * 100) + '% لمدة ' + U.count(k.days, 'day') + (on ? ' · <span class="good">شغالة لحد ' + Cal.info(Cal.day(on.until)).short + '</span>' : '') + '</small>',
        D.btn(U.money(k.cost), 'market', { arg: id, cls: 'small', disabled: !!on || !E.canPay(s, k.cost) }));
    }).join('');
    const why = Ev.canTournament(s);
    return D.head('دعاية') + '<ul class="rows">' + rows + '</ul>' + D.head('بطولة في المحل') +
      '<div class="alert"><b>🏆 بطولة كورة</b><p>جايزة ' + U.money(Ev.TOURNAMENT.prize) + ' واشتراك ' + U.money(Ev.TOURNAMENT.fee) + ' للاعب. بتجيب زحمة وسمعة.</p>' +
      (why ? '<p class="note warn">' + why + '</p>' : '') + D.btn('نظّم البطولة', 'tournament', { cls: 'small primary', disabled: !!why }) + '</div>';
  }

  function manageExpand(s) {
    const cur = DATA.shopLevels[s.shop.level];
    const next = DATA.shopLevels[s.shop.level + 1];
    return '<ol class="levels">' + DATA.shopLevels.slice(1).map((l, i) => '<li class="' + (i + 1 === s.shop.level ? 'now' : i + 1 < s.shop.level ? 'done' : '') + '"><b>' + l.name + '</b><small>' + l.slots + ' أماكن · إيجار ' + U.money(l.rent * DATA.difficulty[s.difficulty].bills) + '</small></li>').join('') + '</ol>' +
      (next ? '<div class="alert info"><b>التوسعة الجاية: ' + next.name + '</b><p>' + (next.slots - cur.slots) + ' أماكن زيادة، والإيجار هيبقى ' + U.money(next.rent * DATA.difficulty[s.difficulty].bills) + ' بدل ' + U.money(cur.rent * DATA.difficulty[s.difficulty].bills) + '.</p>' + D.btn('وسّع بـ ' + U.money(next.cost), 'expand', { cls: 'primary', disabled: !E.canPay(s, next.cost) }) + '</div>' : '<p class="note good">وصلت لأكبر حجم. الصالة صالتك!</p>');
  }

  /* ---------- الرسايل ---------- */
  function mail(s, view) {
    if (!s.inbox.length) return D.empty('مفيش رسايل.');
    return '<ul class="mail">' + s.inbox.map((m) => {
      const open = view.mail === m.id;
      return '<li class="' + (m.read ? '' : 'unread') + (open ? ' open' : '') + '" data-key="' + m.id + '"><button type="button" data-act="mail" data-arg="' + m.id + '" aria-expanded="' + open + '"><span class="face" aria-hidden="true">' + m.face + '</span><span class="mail-head"><b>' + esc(m.title) + '</b><small>' + esc(m.from) + ' · ' + stamp(m.t) + '</small></span></button>' +
        (open ? '<p>' + esc(m.body) + '</p>' : '') + '</li>';
    }).join('') + '</ul>';
  }

  /* ---------- المتصفح ---------- */
  function upcoming(d) {
    const out = [];
    let ram = null, eid = null, school = null;
    for (let i = d + 1; i < d + 420 && (!ram || !eid || !school); i++) {
      if (!ram && Cal.isRamadan(i) && !Cal.isRamadan(i - 1)) ram = i;
      if (!eid && Cal.eid(i) && !Cal.eid(i - 1)) eid = i;
      if (!school && Cal.school(i) !== Cal.school(i - 1)) school = i;
    }
    const names = { term: 'الدراسة', exams: 'الامتحانات', midyear: 'إجازة نص السنة', summer: 'الإجازة الصيفي' };
    if (school) out.push([school, 'بداية ' + names[Cal.school(school)]]);
    if (ram) out.push([ram, 'أول يوم رمضان (تقريباً)']);
    if (eid) out.push([eid, Cal.eid(eid) === 'fitr' ? 'عيد الفطر' : 'عيد الأضحى']);
    for (const g of DATA.games) if (g.releaseDay && g.releaseDay > d) out.push([g.releaseDay, 'نزول لعبة ' + g.name]);
    return out.sort((a, b) => a[0] - b[0]);
  }

  function browser(s) {
    const d = day(s);
    const close = Cal.legalClose(d) % 1440;
    const forecast = [0, 1, 2, 3].map((i) => {
      const w = Cal.weather(s.seed, d + i);
      return '<li><b>' + (i === 0 ? 'النهارده' : i === 1 ? 'بكرة' : Cal.WEEKDAYS[Cal.info(d + i).wd]) + '</b><span aria-hidden="true">' + Cal.WEATHER_ICON[w.kind] + '</span><small>' + Cal.WEATHER_NAME[w.kind] + '</small><small>' + w.max + '° / ' + w.min + '°</small></li>';
    }).join('');
    const m = s.world.market;
    const pct = (v) => { const p = Math.round((v - 1) * 100); return p === 0 ? '<b>عادية</b>' : '<b class="' + (p > 0 ? 'bad' : 'good') + '">' + (p > 0 ? 'غالية ' : 'أرخص ') + Math.abs(p) + '%</b>'; };
    const events = Ev.active(s).map((id) => '<li>' + Ev.NAMES[id] + '</li>').join('');
    const free = L.check(s, 'freelance');
    return '<div class="web"><div class="address" dir="ltr">bawaba-el7ara.eg</div>' +
      '<h3>بوابة الحارة</h3>' +
      '<p>' + Cal.info(d).full + (Cal.holidayName(d) ? ' · ' + Cal.holidayName(d) : '') + (Cal.isRamadan(d) ? ' · ' + Cal.hijri(d).d + ' رمضان' : '') + '. ميعاد قفل المحلات الليلة ' + Cal.timeLabel(close) + '.</p>' +
      '<ul class="forecast">' + forecast + '</ul>' +
      '<h3>سوق الكمبيوتر</h3><div class="market">' + D.kv('الأسعار عموماً', pct(m.all)) + D.kv('الرامات والـ SSD', pct(m.ram * m.all)) + D.kv('كروت الشاشة', pct(m.gpu * m.all)) + '</div>' +
      (events ? '<h3>في المنطقة دلوقتي</h3><ul class="bullets">' + events + '</ul>' : '') +
      '<h3>مواعيد جاية</h3><ul class="agenda">' + upcoming(d).map(([when, name]) => '<li><span>' + name + '</span><b>' + Cal.info(when).short + '</b><small>بعد ' + U.count(when - d, 'day') + '</small></li>').join('') + '</ul>' +
      '<h3>شغل أونلاين</h3><div class="alert"><b>🎨 تصميم بوسترات ولوجوهات</b><p>ساعتين ونص شغل، وتقبض من 180 لـ 420 ج. مرة في اليوم.</p>' + (free ? '<p class="note warn">' + free + '</p>' : '') + D.btn('ابدأ الشغل', 'activity', { arg: 'freelance', cls: 'small primary', disabled: !!free || !!s.player.activity }) + '</div></div>';
  }

  /* ---------- الألعاب ---------- */
  function games(s) {
    const d = day(s);
    const installed = Object.keys(s.library.installed).map((id) => {
      const g = DATA.gameById[id];
      const info = s.library.installed[id];
      const on = s.devices.filter((x) => Dev.canRun(s, x, id)).length;
      return row('g-' + id, '<b>' + g.icon + ' ' + g.name + '</b><small>' + g.size + ' جيجا · ' + (g.online ? 'أونلاين · ' : '') + (on ? 'شغالة على ' + on + ' من أجهزتك' : '<span class="bad">مفيش جهاز يشغّلها</span>') + '</small>' + (info.pirated ? '<small class="bad">نسخة مضروبة: خطر مصنّفات وفيروسات</small>' : ''),
        (info.pirated ? D.btn('هات الأصلية ' + U.money(U.round5(g.license * s.world.market.all)), 'license', { arg: id, cls: 'small primary' }) : '') + D.btn('امسحها', 'uninstall', { arg: id, cls: 'small ghost' }), info.pirated ? 'tall' : '');
    }).join('');
    const downloads = s.library.downloads.map((x, i) => {
      const g = DATA.gameById[x.id];
      const stuck = !En.netUp(s) ? 'متوقف: مفيش نت' : En.quotaLeft(s) <= 0 ? 'متوقف: الباقة خلصت' : i > 0 ? 'مستني دوره' : '';
      return row('dl-' + x.id, '<b>' + (x.update ? 'تحديث ' : '') + g.name + '</b>' + D.bar(((x.size - x.left) / x.size) * 100, 'good', 'التنزيل') + '<small>' + (stuck || 'فاضل ' + x.left.toFixed(1) + ' جيجا') + '</small>', '', 'tall');
    }).join('');
    const others = DATA.games.filter((g) => !s.library.installed[g.id] && !s.library.downloads.some((x) => x.id === g.id)).map((g) => {
      if (g.releaseDay && d < g.releaseDay) return row('n-' + g.id, '<b>' + g.icon + ' ' + g.name + '</b><small>هتنزل ' + Cal.info(g.releaseDay).short + '</small>', '<span class="tag">قريباً</span>');
      const price = g.license && !(s.library.owned && s.library.owned[g.id]) ? U.round5(g.license * s.world.market.all) : 0;
      const where = g.platforms.map((p) => (p === 'pc' ? 'كمبيوتر' : 'كونسول')).join(' و');
      return row('n-' + g.id, '<b>' + g.icon + ' ' + g.name + (g.pop >= 8 ? ' <span class="tag warn">مطلوبة</span>' : '') + '</b><small>' + g.size + ' جيجا · ' + where + ' · محتاجة قوة ' + g.tier + '</small>',
        D.btn(price ? 'أصلية ' + U.money(price) : 'نزّلها', 'install', { arg: g.id, arg2: '', cls: 'small primary', disabled: !E.canPay(s, price) }) +
        (price ? D.btn('مضروبة', 'install', { arg: g.id, arg2: '1', cls: 'small ghost shady' }) : ''), price ? 'tall' : '');
    }).join('');
    return (downloads ? D.head('بينزل دلوقتي') + '<ul class="rows">' + downloads + '</ul>' : '') +
      D.head('متثبتة') + (installed ? '<ul class="rows">' + installed + '</ul>' : D.empty('مفيش ألعاب متثبتة.')) +
      (others ? D.head('متاحة') + '<ul class="rows">' + others + '</ul>' : '') +
      '<p class="note">كل جهاز بياخد أشهر الألعاب لحد ما مساحته تخلص، فالتخزين الكبير بيفرق. التنزيل بياكل من باقة النت.</p>';
  }

  /* ---------- الحماية ---------- */
  function security(s) {
    const d = day(s);
    const av = Dev.hasAntivirus(s);
    const infected = s.devices.filter((x) => x.fault && x.fault.id === 'virus' && (av || x.fault.known));
    const pirated = Dev.pirated(s);
    return '<div class="alert ' + (av ? 'info' : 'warn') + '"><b>🛡️ ' + (av ? 'الأجهزة محمية لحد ' + Cal.info(s.shop.antivirusUntil).short : 'مفيش مضاد فيروسات شغال') + '</b><p>الاشتراك ' + U.money(Ev.ANTIVIRUS) + ' لكل أجهزة المحل 30 يوم، وبيمنع الفيروس يتنقل بين الأجهزة.</p>' + D.btn(av ? 'جدّد 30 يوم كمان' : 'اشترك', 'antivirus', { cls: 'small primary', disabled: !E.canPay(s, Ev.ANTIVIRUS) }) + '</div>' +
      D.head('أجهزة مصابة') + (infected.length ? '<ul class="rows">' + infected.map((x) => row(x.id, '<b>' + esc(x.name) + '</b><small>' + esc(x.fault.symptom) + '</small>', D.btn('نضّفه في الورشة', 'diagnose', { arg: x.id, cls: 'small' }))).join('') + '</ul>' : '<p class="note good">مفيش أجهزة مصابة معروفة.</p>') +
      D.head('المصنّفات') + '<p class="note ' + (pirated ? 'warn' : 'good') + '">' + (pirated ? 'عندك ' + pirated + ' نسخة مضروبة. الحملات ممكن تيجي أي يوم والمحل فاتح: غرامة ومسح للألعاب.' : 'كل ألعابك أصلية، نام وإنت مطمّن.') + '</p>' + (pirated ? D.btn('روح للألعاب', 'app', { arg: 'games', cls: 'small' }) : '') +
      D.head('المحل') + (s.shop.upgrades.camera ? '<p class="note good">📹 الكاميرات شغالة.</p>' : '<p class="note">📹 من غير كاميرات ممكن حاجة تتسرق بالليل أو من الدرج.</p>' + D.btn('ركّب كاميرات (' + U.money(En.upgradePrice(s, 'camera')) + ')', 'buy-upgrade', { arg: 'camera', cls: 'small', disabled: !E.canPay(s, En.upgradePrice(s, 'camera')) }));
  }

  /* ---------- التوظيف ---------- */
  const SKILL = ['', 'مبتدئ', 'شاطر', 'محترف'];
  function hire(s) {
    const e = s.staff.employee;
    const typeName = (t) => (t === 'full' ? 'دوام كامل' : 'وردية بالساعة');
    const wage = (c) => U.money(c.wage) + (c.type === 'full' ? ' في الشهر' : ' في الساعة');
    let html = '';
    if (e) {
      const hours = (v, key) => '<select data-change="shift" data-arg="' + key + '">' + Array.from({ length: 24 }, (_, h) => '<option value="' + h * 60 + '"' + (Math.floor(v / 60) === h ? ' selected' : '') + '>' + Cal.timeLabel(h * 60) + '</option>').join('') + '</select>';
      const len = ((e.end - e.start + 1440) % 1440) / 60;
      html += '<div class="alert info employee"><b>' + e.face + ' ' + e.name + '</b><p>' + typeName(e.type) + ' · ' + SKILL[e.skill] + ' · ' + wage(e) + '</p><p class="dim">' + L.REFERENCE[e.honesty] + '</p>' +
        '<div class="shift"><label>من ' + hours(e.start, 'start') + '</label><label>لـ ' + hours(e.end, 'end') + '</label></div>' +
        '<p>' + (L.employeeOnDuty(s) ? '<span class="good">في الوردية دلوقتي</span>' : 'مش في ورديته دلوقتي') + ' · الوردية ' + len + ' ساعات (أقصاها ' + L.maxShift(e.type) / 60 + ')' + (e.type === 'part' ? ' · متراكم له ' + U.money(e.hours * e.wage) : '') + '</p>' +
        D.btn('مشّيه', 'fire', { cls: 'small ghost danger' }) + '</div>' +
        '<p class="note">الموظف بيفتح المحل ويستقبل ويقعّد الزباين' + (e.skill >= 2 ? ' ويصلّح الأعطال الواضحة' : '') + '. من غيره المحل بيتقفل لما تخرج أو تنام.</p>';
    }
    html += D.head(e ? 'ناس تانية بتدوّر على شغل' : 'ناس بتدوّر على شغل') + (s.staff.candidates.length ? '<ul class="rows">' + s.staff.candidates.map((c) =>
      row(c.id, '<b>' + c.face + ' ' + c.name + '</b><small>' + typeName(c.type) + ' · ' + SKILL[c.skill] + ' · ' + wage(c) + '</small><small>' + L.REFERENCE[c.honesty] + '</small>', D.btn('شغّله', 'hire', { arg: c.id, cls: 'small primary', disabled: !!e }), 'tall')).join('') + '</ul>' : D.empty('مفيش حد متقدم دلوقتي. استنى يومين.')) +
      '<p class="note">المرتبات بالحد الأدنى للأجور تقريباً وبتزيد مع المهارة والأمانة. مرتب الشهر الكامل بينزل أول الشهر، والساعات كل خميس.</p>';
    return html;
  }

  /* ---------- التقارير ---------- */
  function niceMax(v) {
    const p = Math.pow(10, Math.floor(Math.log10(Math.max(v, 100))));
    for (const k of [1, 2, 2.5, 4, 5, 10]) if (k * p >= v) return k * p;
    return 10 * p;
  }
  function barPath(x, y, w, base) {
    const h = base - y;
    if (h <= 0) return '';
    const r = Math.min(4, h, w / 2);
    return 'M' + x + ' ' + base + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) + 'V' + base + 'Z';
  }
  function chartRows(s) {
    const rows = s.money.history.slice(-13).map((h) => ({ day: h.day, in: h.in, out: h.out }));
    rows.push({ day: day(s), in: sumCats(s.money.today.in), out: sumCats(s.money.today.out), today: true });
    return rows;
  }

  function chart(s, view) {
    const rows = chartRows(s);
    const max = niceMax(Math.max(...rows.map((r) => Math.max(r.in, r.out))));
    const Wd = 360, H = 200, axis = 44, top = 10, base = H - 22;
    const n = 14;
    const slot = (Wd - axis - 4) / n;
    const bw = Math.min(24, (slot - 5) / 2);
    const y = (v) => base - (v / max) * (base - top);
    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const v = (max / 4) * i;
      grid += '<line class="grid' + (i === 0 ? ' base' : '') + '" x1="2" x2="' + (Wd - axis) + '" y1="' + y(v) + '" y2="' + y(v) + '"/>' +
        '<text class="axis" x="' + (Wd - 2) + '" y="' + (y(v) + 3.5) + '" text-anchor="end">' + U.num(v) + '</text>';
    }
    /* الأيام من اليمين للشمال: الأقدم على اليمين */
    let marks = '';
    let hits = '';
    rows.forEach((r, i) => {
      const right = Wd - axis - i * slot;
      const mid = right - slot / 2;
      const on = view.hover === i;
      if (on) marks += '<rect class="band" x="' + (right - slot) + '" y="' + top + '" width="' + slot + '" height="' + (base - top) + '"/>';
      marks += '<path class="in" d="' + barPath(mid + 1, y(r.in), bw, base) + '"/><path class="out" d="' + barPath(mid - bw - 1, y(r.out), bw, base) + '"/>';
      if (i % 2 === (rows.length - 1) % 2) marks += '<text class="axis" x="' + mid + '" y="' + (H - 7) + '" text-anchor="middle">' + Cal.info(r.day).d + '</text>';
      hits += '<rect class="hit" data-hover="' + i + '" x="' + (right - slot) + '" y="0" width="' + slot + '" height="' + H + '"/>';
    });
    let tip = '';
    const h = view.hover != null ? rows[view.hover] : null;
    if (h) {
      const mid = Wd - axis - view.hover * slot - slot / 2;
      const pos = U.clamp((mid / Wd) * 100, 24, 76);
      tip = '<div class="tip" style="left:' + pos.toFixed(1) + '%"><b>' + (h.today ? 'النهارده (لسه)' : Cal.info(h.day).label) + '</b><span><i class="key in"></i>دخل ' + U.money(h.in) + '</span><span><i class="key out"></i>مصاريف ' + U.money(h.out) + '</span><span>الصافي ' + U.signed(h.in - h.out) + ' ج</span></div>';
    }
    return '<figure class="chart"><figcaption><b>الدخل والمصاريف، ' + (rows.length === 1 ? 'النهارده' : 'آخر ' + U.count(rows.length, 'day')) + '</b><span class="legend"><span><i class="key in"></i>دخل</span><span><i class="key out"></i>مصاريف</span></span></figcaption>' +
      '<div class="plot" dir="ltr"><svg viewBox="0 0 ' + Wd + ' ' + H + '" role="img" aria-label="أعمدة الدخل والمصاريف يوم بيوم، وتحتها زرار يعرضها كجدول">' + grid + marks + hits + '</svg>' + tip + '</div>' +
      D.btn(view.chartTable ? 'إخفي الجدول' : 'اعرضها كجدول', 'chart-table', { cls: 'small ghost' }) +
      (view.chartTable ? '<table><thead><tr><th>اليوم</th><th>دخل</th><th>مصاريف</th><th>صافي</th></tr></thead><tbody>' + rows.slice().reverse().map((r) => '<tr><td>' + (r.today ? 'النهارده' : Cal.info(r.day).short) + '</td><td>' + U.num(r.in) + '</td><td>' + U.num(r.out) + '</td><td class="' + (r.in - r.out >= 0 ? 'good' : 'bad') + '">' + U.signed(r.in - r.out) + '</td></tr>').join('') + '</tbody></table>' : '') +
      '<p class="note">السلف والجمعية مش محسوبين في الدخل والمصاريف هنا.</p></figure>';
  }

  function breakdown(s) {
    const days = s.money.history.slice(-6).map((h) => h.cats).concat([s.money.today]);
    const add = (dir) => {
      const t = {};
      for (const c of days) for (const [k, v] of Object.entries(c[dir] || {})) if (k !== 'loan' && k !== 'gam3eya') t[k] = (t[k] || 0) + v;
      return Object.entries(t).sort((a, b) => b[1] - a[1]);
    };
    const list = (title, items, cls) => {
      if (!items.length) return '';
      const max = items[0][1];
      return '<div class="split"><h3>' + title + '</h3><ul>' + items.map(([k, v]) => '<li><span>' + (E.CATS[k] || k) + '</span><span class="track"><i class="' + cls + '" style="width:' + ((v / max) * 100).toFixed(1) + '%"></i></span><b>' + U.num(v) + '</b></li>').join('') + '</ul></div>';
    };
    return list('الفلوس جت منين (آخر 7 أيام)', add('in'), 'in') + list('الفلوس راحت فين (آخر 7 أيام)', add('out'), 'out');
  }

  function reports(s, view) {
    const week = s.money.history.slice(-6);
    const profit = week.reduce((a, h) => a + h.in - h.out, 0) + sumCats(s.money.today.in) - sumCats(s.money.today.out);
    const served = week.reduce((a, h) => a + h.served, 0) + s.today.served;
    const lost = week.reduce((a, h) => a + h.lost, 0) + s.today.lost;
    const tile = (label, value, cls) => '<div class="stat"><span>' + label + '</span><b class="' + (cls || '') + '">' + value + '</b></div>';
    return '<div class="stats">' + tile('معاك دلوقتي', U.money(s.money.cash)) + tile('صافي 7 أيام', U.signed(profit) + ' ج', profit >= 0 ? 'good' : 'bad') +
      tile('زباين 7 أيام', U.num(served) + (lost ? ' <small>ومشي ' + U.num(lost) + '</small>' : '')) + tile('التقييم', s.reputation.score.toFixed(1) + ' من 5 <small>(' + U.count(s.reputation.count, 'review') + ')</small>') + '</div>' +
      chart(s, view) + breakdown(s);
  }

  /* ---------- الأهداف ---------- */
  function goals(s) {
    const stage = s.goals.dream;
    const dream = '<ol class="dream">' + DATA.dream.map((g, i) => {
      const done = i < stage;
      const now = i === stage;
      return '<li class="' + (done ? 'done' : now ? 'now' : '') + '"><span class="dream-icon" aria-hidden="true">' + (done ? '✓' : g.icon) + '</span><div><b>' + g.name + '</b><small>' + U.money(g.cost) + '</small>' +
        (now ? D.bar(Math.min(100, (s.money.cash / g.cost) * 100), 'good', 'جمعت منها') + D.btn('ادفعها', 'dream', { cls: 'small primary', disabled: !E.canPay(s, g.cost) }) : '') + '</div></li>';
    }).join('') + '</ol>';
    const ach = '<ul class="achievements">' + Object.entries(DATA.achievements).map(([id, a]) => {
      const got = s.goals.achievements[id] != null;
      return '<li class="' + (got ? 'got' : '') + '"><span aria-hidden="true">' + a.icon + '</span><b>' + a.name + '</b><small>' + a.desc + (got ? ' · ' + Cal.info(Cal.day(s.goals.achievements[id])).short : '') + '</small></li>';
    }).join('') + '</ul>';
    return D.head('حلم العمر: تتجوز') + (stage >= DATA.dream.length ? '<p class="note good">مبروك! حققت الحلم. المحل بقى مصدر رزق بيتك.</p>' : '') + dream + D.head('إنجازاتك') + ach;
  }

  /* ---------- الإعدادات ---------- */
  function settings(s, view) {
    const st = s.settings;
    return D.toggle(st.sound !== false, 'setting', 'الصوت', 'جرس الباب والفلوس والتنبيهات', 'sound') +
      D.toggle(st.daySummary, 'setting', 'ملخص آخر اليوم', 'يظهر لما تصحى', 'daySummary') +
      D.toggle(st.pauseEvents, 'setting', 'هدّي الوقت عند المشاكل', 'لو الوقت سريع وحصلت مشكلة يرجع للسرعة العادية', 'pauseEvents') +
      D.toggle(st.guide !== false, 'setting', 'سهم «المطلوب منك»', 'بيوريك تروح فين وتعمل إيه', 'guide') +
      D.head('الحفظ') + '<p class="note">اللعبة بتتحفظ لوحدها في المتصفح كل ساعة لعب وبعد كل أمر.</p>' +
      '<div class="job-actions">' + D.btn('احفظ دلوقتي', 'save-now', { cls: 'primary' }) + D.btn('انسخ الحفظ', 'export') + D.btn('استرجع حفظ', 'import-open') + '</div>' +
      D.head('اللعبة') + '<div class="job-actions">' + D.btn('إزاي تلعب', 'help') + D.btn('ارجع للقايمة الرئيسية', 'to-menu') + '</div>' +
      '<p class="note dim">محاكي السايبر · نسخة 2.0 · الأسعار تقريبية وأسماء الألعاب خيالية.</p>';
  }

  /* ---------- نظام التشغيل ---------- */
  const APPS = {
    store: { icon: '🛒', name: 'المتجر', tabs: [['devices', 'أجهزة'], ['parts', 'قطع'], ['upgrades', 'تجهيزات'], ['tools', 'أدوات'], ['supplies', 'مستلزمات']], render: (s, v) => {
      const t = sub(v, 'store', 'devices');
      return t === 'parts' ? storeParts(s, v) : t === 'upgrades' ? storeUpgrades(s) : t === 'tools' ? UI.toolsView(s) : t === 'supplies' ? storeSupplies(s) : storeDevices(s);
    } },
    builder: { icon: '🧩', name: 'المجمّع', render: (s, v) => UI.builderView(s, v.pcBuild || (v.pcBuild = UI.newBuild(null))) },
    wallet: { icon: '👛', name: 'المحفظة', badge: (s) => UI.urgentBills(s), tabs: [['bills', 'الفواتير'], ['loans', 'السلف'], ['debts', 'الشكك'], ['ledger', 'الدفتر']], render: (s, v) => {
      const t = sub(v, 'wallet', 'bills');
      return '<p class="balance">معاك <b>' + U.money(s.money.cash) + '</b></p>' + (t === 'loans' ? walletLoans(s, v) : t === 'debts' ? walletDebts(s) : t === 'ledger' ? walletLedger(s) : walletBills(s));
    } },
    manage: { icon: '🗂️', name: 'إدارة المحل', tabs: [['prices', 'الأسعار'], ['policy', 'القوانين'], ['net', 'النت'], ['ads', 'دعاية'], ['expand', 'توسيع']], render: (s, v) => {
      const t = sub(v, 'manage', 'prices');
      return t === 'policy' ? managePolicy(s) : t === 'net' ? manageNet(s) : t === 'ads' ? manageAds(s) : t === 'expand' ? manageExpand(s) : managePrices(s);
    } },
    mail: { icon: '✉️', name: 'الرسايل', badge: (s) => UI.unread(s), render: mail },
    browser: { icon: '🌐', name: 'المتصفح', render: browser },
    games: { icon: '🎮', name: 'الألعاب', badge: (s) => UI.missingGames(s).length, render: games },
    security: { icon: '🛡️', name: 'الحماية', badge: (s) => (Dev.hasAntivirus(s) ? s.devices.filter((d) => d.fault && d.fault.id === 'virus').length : 0), render: security },
    hire: { icon: '👥', name: 'التوظيف', render: hire },
    reports: { icon: '📊', name: 'التقارير', render: reports },
    goals: { icon: '💍', name: 'الأهداف', render: goals },
    settings: { icon: '⚙️', name: 'الإعدادات', render: settings }
  };
  UI.APPS = APPS;
  /* محتوى تطبيق لوحده (للموبايل ولمحل القطع) */
  UI.appBody = (s, view, id) => {
    const a = APPS[id];
    return (a.tabs ? tabsFor(id, a.tabs, sub(view, id, a.tabs[0][0])) : '') + '<div class="os-body" data-key="app-' + id + '">' + a.render(s, view) + '</div>';
  };

  function desktop(s) {
    return '<div class="os-desktop" data-key="desk"><ul class="os-icons">' + Object.entries(APPS).map(([id, a]) => {
      const b = a.badge ? a.badge(s) : 0;
      return '<li><button type="button" class="os-icon" data-act="app" data-arg="' + id + '"><span class="glyph" aria-hidden="true">' + a.icon + (b ? '<em class="badge">' + b + '</em>' : '') + '</span><span>' + a.name + '</span></button></li>';
    }).join('') + '</ul></div>';
  }

  UI.screens.computer = (s, view) => {
    const id = view.app && APPS[view.app] ? view.app : null;
    const a = id ? APPS[id] : null;
    let body;
    if (!a) body = desktop(s);
    else {
      body = '<section class="os-window" data-key="win-' + id + '" aria-label="' + a.name + '"><header class="os-title"><span>' + a.icon + ' ' + a.name + '</span>' + D.btn('✕', 'app', { arg: '', cls: 'os-close', aria: 'اقفل ' + a.name }) + '</header>' +
        (a.tabs ? tabsFor(id, a.tabs, sub(view, id, a.tabs[0][0])) : '') +
        '<div class="os-body">' + a.render(s, view) + '</div></section>';
    }
    const net = En.netUp(s) && En.quotaLeft(s) > 0;
    return '<div class="os">' + body +
      '<footer class="os-bar">' + D.btn('◈ نظام المعلّم', 'app', { arg: '', cls: 'os-start' }) + '<span class="os-tray"><span title="' + (net ? 'متصل' : 'مفيش نت') + '">' + (net ? '📶' : '📵') + '</span><span>' + Cal.timeLabel(Cal.tod(s.time.minute)) + '</span></span></footer></div>';
  };

  /* ---------- الأوامر ---------- */
  const A = UI.actions;
  /* التطبيقات دي معاك على الموبايل، والباقي محتاج كمبيوتر المحل */
  const ON_PHONE = ['mail', 'wallet', 'goals', 'reports', 'settings', 'hire'];
  UI.ON_PHONE = ON_PHONE;
  A.app = (id, tab) => {
    const v = UI.view;
    if (id === 'builder' && v.app !== 'builder') v.pcBuild = null;
    v.hover = null;
    v.sheet = null;
    if (id && tab) v.appTab[id] = tab;
    if (v.panel === 'parts' && id === 'store') return UI.render();
    const atShop = UI.s.player.loc === 'shop';
    const phone = ON_PHONE.includes(id);
    if (v.panel === 'computer' || (atShop && !(v.panel === 'phone' && phone))) {
      v.app = id || null;
      return UI.openPanel('computer');
    }
    if (phone) return UI.openPanel('phone', { phoneTab: id });
    if (id) UI.toast('محتاج كمبيوتر المحل عشان تفتح «' + APPS[id].name + '»', 'warn');
    return UI.render();
  };
  A.subtab = (app, tab) => { UI.view.appTab[app] = tab; UI.changed(true); };
  A['buy-preset'] = (id) => UI.result(Dev.buyPreset(UI.s, id));
  A['buy-console'] = (id) => UI.result(Dev.buyConsole(UI.s, id));
  A['buy-part'] = (id, used) => UI.result(W.buyStock(UI.s, id, !!used));
  A['buy-upgrade'] = (id) => UI.result(En.buyUpgrade(UI.s, id));
  A['pay-bill'] = (id) => UI.result(E.payBill(UI.s, id), 'اتدفعت');
  A['pay-all'] = () => {
    const s = UI.s;
    let n = 0;
    for (const b of E.unpaid(s).slice().sort((a, c) => a.due - c.due)) if (E.canPay(s, b.amount) && E.payBill(s, b.id).ok) n++;
    UI.result(n ? { ok: true, msg: 'دفعت ' + n + (n === 1 ? ' فاتورة' : ' فواتير') } : { ok: false, msg: 'مفيش فلوس كفاية' });
  };
  A['pay-loan'] = (id, amount) => UI.result(E.payLoan(UI.s, id, Number(amount)), 'سدّدت');
  A.finance = () => UI.confirm({ title: 'تقدّم على القرض؟', text: 'هتاخد ' + U.money(E.FINANCE.amount) + ' وترجّع ' + U.money(E.FINANCE.total) + '. لو اتأخرت في الأقساط هتتزنق.', yes: 'قدّم', onYes: () => UI.result(E.takeFinance(UI.s), 'وصلتك فلوس القرض') });
  A['gam-join'] = () => UI.result(E.joinGam3eya(UI.s, UI.view.gamTurn || 5));
  UI.changes['gam-turn'] = (v) => { UI.view.gamTurn = Number(v); UI.changed(true); };
  A.collect = (id) => UI.result(C.collect(UI.s, id));
  A.forgive = (id) => UI.result(C.forgive(UI.s, id));
  A.price = (cat, delta) => { const p = UI.s.shop.prices; p[cat] = U.clamp(p[cat] + Number(delta), 5, 250); UI.changed(); };
  A.policy = (key) => { UI.s.shop.policy[key] = !UI.s.shop.policy[key]; UI.changed(); };
  A['policy-set'] = (key, value) => { UI.s.shop.policy[key] = value; UI.changed(); };
  A['set-plan'] = (id) => UI.result(En.setPlan(UI.s, id));
  A.topup = () => UI.result(En.topup(UI.s));
  A.market = (id) => UI.result(Ev.market(UI.s, id));
  A.tournament = () => { if (UI.result(Ev.tournament(UI.s))) UI.resume(); };
  A.expand = () => UI.result(En.expand(UI.s));
  A.mail = (id) => {
    const m = UI.s.inbox.find((x) => x.id === id);
    if (!m) return;
    m.read = true;
    UI.view.mail = UI.view.mail === id ? null : id;
    UI.changed();
  };
  A.install = (id, pirated) => {
    const run = () => { if (UI.result(En.install(UI.s, id, !!pirated))) UI.resume(); };
    if (!pirated) return run();
    UI.confirm({ title: 'نسخة مضروبة؟', text: 'ببلاش، بس بتزوّد خطر الفيروسات وحملات المصنّفات (غرامة كبيرة).', yes: 'نزّلها برضه', tone: 'danger', onYes: run });
  };
  A.license = (id) => UI.result(En.licenseGame(UI.s, id));
  A.uninstall = (id) => UI.confirm({ title: 'تمسح ' + DATA.gameById[id].name + '؟', text: 'لو رجعت تنزّلها هتاخد من الباقة تاني.', yes: 'امسح', tone: 'danger', onYes: () => UI.result(En.uninstall(UI.s, id)) });
  A.antivirus = () => UI.result(Ev.antivirus(UI.s));
  A.hire = (id) => UI.result(L.hire(UI.s, id));
  A.fire = () => { const e = UI.s.staff.employee; if (e) UI.confirm({ title: 'تمشّي ' + e.name + '؟', text: 'هيتحسب له اللي اشتغله كفاتورة مرتب.', yes: 'مشّيه', tone: 'danger', onYes: () => UI.result(L.fire(UI.s)) }); };
  UI.changes.shift = (value, which) => {
    const e = UI.s.staff.employee;
    if (!e) return;
    L.setShift(UI.s, which === 'start' ? Number(value) : e.start, which === 'end' ? Number(value) : e.end);
    UI.changed(true);
  };
  A['chart-table'] = () => { UI.view.chartTable = !UI.view.chartTable; UI.changed(true); };
  A.dream = () => {
    const g = DATA.dream[UI.s.goals.dream];
    if (g) UI.confirm({ title: g.icon + ' ' + g.name, text: 'تدفع ' + U.money(g.cost) + '؟ اتأكد إن معاك فلوس للإيجار والفواتير بعدها.', yes: 'ادفع', onYes: () => UI.result(Ev.payDream(UI.s)) });
  };
})(window);
