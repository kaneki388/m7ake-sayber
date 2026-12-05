/* الورشة: استلام الأجهزة وفحصها وتصليحها وتسليمها، وطلبات التجميع، والمخزن. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const { U, D, DATA, Cal, Devices: Dev, Life: L, Workshop: W, Econ: E } = CS;
  const UI = CS.UI;
  const esc = U.esc;

  const dayLabel = (d) => {
    const today = Cal.day(UI.s.time.minute);
    if (d === today) return 'النهارده';
    if (d === today + 1) return 'بكرة';
    if (d < today) return 'فات ميعاده';
    return Cal.info(d).label;
  };

  const rigLine = (parts) => ['cpu', 'ram', 'gpu', 'storage', 'psu']
    .map((c) => (parts[c] ? DATA.partById[parts[c]].name : null)).filter(Boolean).join('، ');

  /* ---------- الصيانة ---------- */
  function jobCard(s, j) {
    const own = !!j.deviceId;
    const title = own ? esc(j.rigName) + ' <small>من أجهزتك</small>' : esc(j.client);
    let foot = '';
    if (j.status === 'new') {
      foot = D.btn('استلم الجهاز', 'job-accept', { arg: j.id, cls: 'primary' }) + D.btn('اعتذر', 'job-reject', { arg: j.id, cls: 'ghost' });
    } else if (j.status === 'ready') {
      foot = D.btn('سلّمه واقبض', 'job-open', { arg: j.id, cls: 'primary' });
    } else foot = D.btn('افتحه على الترابيزة', 'job-open', { arg: j.id, cls: 'primary' });
    return '<article class="job ' + j.status + '" data-key="' + j.id + '">' +
      '<div class="job-top"><span class="job-icon" aria-hidden="true">' + (own ? '🏪' : '🖥️') + '</span><div><b>' + title + '</b>' +
      (own ? '' : '<small>' + j.rigName + (j.comeback ? ' · راجع تاني' : ' · يتسلّم ' + dayLabel(j.deadline)) + '</small>') + '</div>' +
      (!own && !j.comeback ? '<span class="job-fee" title="المصنعية المتوقعة">مصنعية ' + U.money(j.labor) + '</span>' : '') + '</div>' +
      '<p class="symptom">«' + esc(j.symptom) + '»</p>' +
      '<div class="job-actions">' + foot + '</div></article>';
  }

  function repairList(s) {
    const jobs = s.workshop.jobs;
    const group = (title, list) => (list.length ? D.head(title) + '<div class="job-list">' + list.map((j) => jobCard(s, j)).join('') + '</div>' : '');
    const ready = jobs.filter((j) => j.status === 'ready');
    const open = jobs.filter((j) => j.status === 'open');
    const fresh = jobs.filter((j) => j.status === 'new');
    const broken = s.devices.filter((d) => d.fault && !jobs.some((j) => j.deviceId === d.id));
    let html = group('جاهز للتسليم', ready) + group('مستني ردك', fresh) + group('على الترابيزة', open);
    if (broken.length) {
      html += D.head('أجهزة محلك العطلانة') + '<div class="job-list">' + broken.map((d) =>
        '<article class="job open" data-key="br-' + d.id + '"><div class="job-top"><span class="job-icon" aria-hidden="true">⚠️</span><div><b>' + esc(d.name) + '</b></div></div><p class="symptom">«' + esc(d.fault.symptom) + '»</p><div class="job-actions">' +
        D.btn(d.fault.known ? 'صلّحه' : 'افحصه', d.fault.known ? 'device' : 'diagnose', { arg: d.id, cls: 'primary' }) + '</div></article>').join('') + '</div>';
    }
    if (!html) html = D.empty('مفيش أجهزة في الورشة دلوقتي. الناس بتجيب أجهزتها وإنت فاتح من 10 الصبح لـ 10 بالليل، والسمعة الحلوة واليافطة المنوّرة بيجيبوا شغل أكتر.');
    return skill(s) + html;
  }

  function skill(s) {
    const level = W.level(s);
    const into = s.player.xp - (level - 1) * 160;
    return '<div class="skill"><span><b>مهارتك في الصيانة: ' + level + ' من 5</b><small>' + (level >= 3 ? 'بقيت تلقط العيب من أول نظرة' : 'عند المستوى 3 هتاخد ترشيحات للعيب') + '</small></span>' +
      D.bar(level >= 5 ? 100 : (into / 160) * 100, 'good', 'تقدم المهارة') + '</div>';
  }

  function delivery(s, j) {
    const late = Cal.day(s.time.minute) > j.deadline;
    const modes = j.comeback ? ['fair'] : ['low', 'fair', 'high', 'scam'];
    return '<section class="delivery">' + D.head('الحساب') +
      (j.comeback ? '<p class="note">ده جهاز راجع بعد تصليحة فاتت، فالتصليح ببلاش.</p>'
        : '<p class="note">القطع كلّفتك ' + U.money(j.cost) + '، والمصنعية المعتادة ' + U.money(j.labor) + '.' + (late ? ' <span class="bad">اتأخرت على الميعاد، فالزبون هيخصم 20%.</span>' : '') + '</p>') +
      '<div class="stack">' + modes.map((m) => {
        let amount = W.price(j, m);
        if (late) amount = U.round5(amount * 0.8);
        const P = W.PRICING[m];
        const label = j.comeback ? 'سلّم الجهاز' : P.name;
        const hint = j.comeback ? 'من غير فلوس' : P.hint;
        return D.btn('<span><b>' + label + '</b><small>' + hint + '</small></span><strong>' + U.money(amount) + '</strong>', 'deliver', { arg: j.id, arg2: m, cls: 'choice' + (m === 'scam' ? ' shady' : '') });
      }).join('') + '</div></section>';
  }

  function bench(s, view, j) {
    const own = !!j.deviceId;
    const dev = W.jobDevice(s, j);
    let html = '<div class="bench-head">' + D.btn('→ الأجهزة', 'job-back', { cls: 'small ghost' }) +
      '<div><h2>' + esc(own ? j.rigName : j.client) + '</h2><small>' + (own ? 'من أجهزة المحل' : j.rigName + (j.comeback ? '' : ' · يتسلّم ' + dayLabel(j.deadline))) + '</small></div>' +
      (j.status !== 'new' && !own ? D.btn('رجّعه لصاحبه', 'job-reject', { arg: j.id, cls: 'small ghost danger' }) : '') + '</div>' +
      '<p class="symptom big">«' + esc(j.symptom) + '»</p>' +
      (own || !j.parts ? '' : '<p class="note">' + rigLine(j.parts) + '</p>');

    if (!dev) return html + D.empty('الجهاز ده مبقاش موجود.');
    if (j.status === 'new') {
      return html + '<div class="job-actions">' + D.btn('استلم الجهاز', 'job-accept', { arg: j.id, cls: 'primary big' }) + D.btn('اعتذر', 'job-reject', { arg: j.id, cls: 'ghost' }) + '</div>';
    }
    if (j.status === 'ready') return html + '<p class="note good">اتصلّح وشغال. حدّد السعر وسلّمه.</p>' + delivery(s, j);
    if (own && dev.seat) return html + '<p class="note warn">فيه زبون قاعد عليه دلوقتي.</p>';

    const busy = s.player.activity;
    const fault = DATA.faults[j.faultId];
    if (own && fault.obvious) {
      return html + '<div class="alert info"><b>العيب باين: ' + fault.name + '</b></div>' + optionList(s, view, j, j.faultId);
    }

    /* الفحوصات */
    html += D.head('1. افحص') + '<div class="tests">' + Object.keys(DATA.tests).map((id) => {
      const t = W.testInfo(s, id);
      const result = j.testsDone[id];
      if (result) return '<div class="test done" data-key="t-' + id + '"><span>' + t.icon + ' ' + t.name + '</span><p>' + result + '</p></div>';
      return '<div class="test" data-key="t-' + id + '">' + D.btn('<span>' + t.icon + ' ' + t.name + '</span><small>' + (t.missing ? 'محتاج ' + t.missing : U.duration(t.min)) + '</small>', t.missing ? 'app' : 'test', { arg: t.missing ? 'store' : j.id, arg2: t.missing ? 'tools' : id, cls: 'choice' + (t.missing ? ' locked' : ''), disabled: !t.missing && !!busy }) + '</div>';
    }).join('') + '</div>';

    const level = W.level(s);
    const suspects = W.suspects(s, j);
    if (level >= 3 && Object.keys(j.testsDone).length) {
      html += '<p class="note">المشتبه فيهم حسب خبرتك: ' + (suspects.length ? suspects.map((id) => DATA.faults[id].name).join('، ') : 'مفيش حاجة مطابقة') + '</p>';
    }

    /* التشخيص */
    const faults = Object.entries(DATA.faults).filter(([id, f]) => f.w > 0 && !(id === 'gpu' && !j.parts.gpu));
    html += D.head('2. شخّص: العيب في إيه؟') + '<div class="chips diag">' + faults.map(([id, f]) => {
      const wrong = j.wrong.includes(id);
      const dim = level >= 3 && Object.keys(j.testsDone).length && !suspects.includes(id);
      return '<button type="button" class="chip' + (view.diag === id ? ' on' : '') + (wrong ? ' wrong' : '') + (dim ? ' faded' : '') + '" data-act="diag" data-arg="' + id + '" aria-pressed="' + (view.diag === id) + '"' + (wrong ? ' disabled' : '') + '>' + f.name + '</button>';
    }).join('') + '</div>';

    if (view.diag && !j.wrong.includes(view.diag)) html += D.head('3. صلّح') + optionList(s, view, j, view.diag);
    else html += '<p class="note">اختار العيب اللي شاكك فيه عشان تشوف قطع الغيار. لو غلطت، القطعة بترجع بس وقتك بيروح.</p>';
    return html;
  }

  function optionList(s, view, j, faultId) {
    const opts = W.options(s, j, faultId);
    const mins = W.repairMinutes(s, faultId);
    if (!opts.length) return '<p class="note warn">مفيش قطعة متوافقة مع الجهاز ده للعيب ده.</p>';
    return '<div class="stack">' + opts.map((o) =>
      D.btn('<span><b>' + o.label + '</b><small>الشغل ياخد ' + U.duration(mins) + '</small></span><strong>' + (o.cost ? U.money(o.cost) : 'من عندك') + '</strong>', 'repair', { arg: j.id, arg2: faultId, arg3: o.key + '|' + (o.uid || ''), cls: 'choice', disabled: !!s.player.activity || (o.cost > 0 && !E.canPay(s, o.cost)) })
    ).join('') + '</div>';
  }

  /* ---------- التجميع ---------- */
  const NEEDS_SCREEN = (o) => !o || DATA.buildTypes[o.type].monitor;
  const catsFor = (o) => DATA.catOrder.filter((c) => NEEDS_SCREEN(o) || (c !== 'monitor' && c !== 'periph'));

  function requirements(T) {
    const out = ['رام ' + T.minRam + ' جيجا+', 'تخزين ' + T.minGB + ' جيجا+'];
    if (T.ssd) out.push('SSD');
    if (T.monitor) out.push('شاشة وكيبورد');
    return out;
  }

  function orderCard(s, o) {
    const T = DATA.buildTypes[o.type];
    let foot;
    if (o.status === 'new') foot = D.btn('اقبل الطلب', 'job-accept', { arg: o.id, cls: 'primary' }) + D.btn('اعتذر', 'job-reject', { arg: o.id, cls: 'ghost' });
    else if (o.status === 'building') foot = '<span class="note">بيتجمّع دلوقتي…</span>';
    else foot = D.btn('ابدأ التجميع', 'build-open', { arg: o.id, cls: 'primary' }) + D.btn('إلغي', 'job-reject', { arg: o.id, cls: 'ghost danger' });
    return '<article class="job order ' + o.status + '" data-key="' + o.id + '">' +
      '<div class="job-top"><span class="job-icon" aria-hidden="true">🧩</span><div><b>' + esc(o.client) + '</b><small>' + T.name + ' · يتسلّم ' + dayLabel(o.deadline) + '</small></div><span class="job-fee">ميزانيته ' + U.money(o.budget) + '</span></div>' +
      '<p class="symptom">«' + esc(o.ask) + '»</p>' +
      '<p class="reqs">' + requirements(T).map((r) => '<span class="tag">' + r + '</span>').join('') + '</p>' +
      '<div class="job-actions">' + foot + '</div></article>';
  }

  function orderList(s) {
    const orders = s.workshop.orders;
    return '<div class="shop-build">' + D.btn('<span><b>جمّع جهاز جديد للمحل</b><small>أرخص من الجاهز لو عرفت تختار القطع</small></span>', 'build-open', { arg: '', cls: 'choice' }) + '</div>' +
      D.head('طلبات الزباين') +
      (orders.length ? '<div class="job-list">' + orders.map((o) => orderCard(s, o)).join('') + '</div>' : D.empty('مفيش طلبات دلوقتي. بتيجي لما سمعتك تبقى 2.8 نجوم أو أكتر والمحل فاتح.'));
  }

  /* هل القطعة دي بتعمل مشكلة توافق مع اللي متختار */
  function clashes(sel, cat, id) {
    const parts = W.selParts(sel);
    const real = (list) => list.filter((p) => !p.startsWith('ناقص'));
    const without = real(Dev.compat(Object.assign({}, parts, { [cat]: null }), false)).length;
    return real(Dev.compat(Object.assign({}, parts, { [cat]: id }), false)).length > without;
  }

  function partSelect(s, sel, cat) {
    const v = sel[cat];
    const cur = v ? (v.src === 'inv' ? 'inv:' + v.uid : v.src + ':' + v.id) : '';
    const opt = (value, label) => '<option value="' + value + '"' + (value === cur ? ' selected' : '') + '>' + label + '</option>';
    const mark = (id) => (clashes(sel, cat, id) ? '✗ ' : '');
    const parts = DATA.parts.filter((p) => p.cat === cat);
    const inv = s.inventory.parts.filter((x) => DATA.partById[x.id].cat === cat);
    let html = opt('', cat === 'gpu' ? 'من غير كارت منفصل' : 'اختار…');
    if (inv.length) html += '<optgroup label="من المخزن">' + inv.map((x) => opt('inv:' + x.uid, mark(x.id) + DATA.partById[x.id].name + (x.used ? ' (مستعمل)' : ''))).join('') + '</optgroup>';
    html += '<optgroup label="شراء">' + parts.map((p) => opt('new:' + p.id, mark(p.id) + p.name + ' — ' + U.money(E.partPrice(s, p.id)))).join('') + '</optgroup>';
    const usable = parts.filter((p) => !p.used && p.price > 0);
    if (usable.length) html += '<optgroup label="استيراد مستعمل">' + usable.map((p) => opt('used:' + p.id, mark(p.id) + p.name + ' — ' + U.money(E.usedPartPrice(s, p.id)))).join('') + '</optgroup>';
    return '<label class="pick-part' + (v && clashes(sel, cat, v.id) ? ' clash' : '') + '" data-key="sel-' + cat + '"><span>' + DATA.cats[cat] + '</span><select data-change="part" data-arg="' + cat + '">' + html + '</select></label>';
  }

  /* b.orderId فاضي يعني تجميع جهاز للمحل، وإلا طلب زبون */
  UI.builderView = (s, b) => {
    const o = b.orderId ? W.order(s, b.orderId) : null;
    if (b.orderId && (!o || o.status !== 'open')) return D.empty(o ? 'التجميعة دي شغالة دلوقتي.' : 'الطلب ده مبقاش موجود.', D.btn('رجوع للطلبات', 'build-close', { cls: 'primary' }));
    const cats = catsFor(o);
    const sel = Object.fromEntries(Object.entries(b.sel).filter(([c]) => cats.includes(c)));
    const parts = W.selParts(sel);
    const cost = W.selCost(s, sel);
    const problems = o ? W.orderProblems(s, o, sel) : Dev.compat(parts, true);
    const perf = Dev.perfOfParts(parts);
    const T = o ? DATA.buildTypes[o.type] : null;
    const over = o && cost > o.budget;
    const slotsFull = !o && s.devices.length >= Dev.slots(s);
    const catName = perf ? DATA.categories[Dev.category({ kind: 'pc', parts })].name : '—';
    const blocked = problems.length > 0 || over || slotsFull || !E.canPay(s, cost) || !!s.player.activity;
    let why = '';
    if (slotsFull) why = 'مفيش مكان فاضي في المحل. كبّره الأول.';
    else if (problems.length) why = '';
    else if (over) why = 'التكلفة عدّت ميزانية الزبون.';
    else if (!E.canPay(s, cost)) why = 'الفلوس اللي معاك مش مكفية القطع.';
    else if (s.player.activity) why = 'خلّص اللي في إيدك الأول.';

    return '<div class="builder">' +
      '<div class="bench-head">' + D.btn('→ رجوع', 'build-close', { cls: 'small ghost' }) +
      '<div><h2>' + (o ? 'تجميعة ' + esc(o.client) : 'جهاز جديد للمحل') + '</h2><small>' + (o ? '«' + esc(o.ask) + '»' : 'محتاج شاشة وكيبورد عشان الزبون يقعد عليه') + '</small></div></div>' +
      (T ? '<p class="reqs">' + requirements(T).map((r) => '<span class="tag">' + r + '</span>').join('') + '</p>' : '') +
      '<div class="part-grid">' + cats.map((c) => partSelect(s, sel, c)).join('') + '</div>' +
      '<div class="build-sum">' +
      D.kv('تكلفة القطع', U.money(cost)) +
      (o ? D.kv('ميزانية الزبون', U.money(o.budget)) + D.kv('مكسبك', '<span class="' + (o.budget - cost > 0 ? 'good' : 'bad') + '">' + U.money(o.budget - cost) + '</span>')
        : D.kv('فئة الجهاز', catName) + D.kv('سعر ساعته', perf ? U.money(s.shop.prices[Dev.category({ kind: 'pc', parts })]) : '—')) +
      D.kv('قوة الأداء', perf ? perf.toFixed(1) + (T ? ' (المطلوب ' + T.minPerf.toFixed(1) + ')' : ' من 5') : '—') +
      '</div>' +
      (problems.length ? '<ul class="problems">' + problems.map((p) => '<li>' + p + '</li>').join('') + '</ul>' : '<p class="note good">التجميعة متوافقة وجاهزة.</p>') +
      (why ? '<p class="note bad">' + why + '</p>' : '') +
      '<div class="job-actions">' + D.btn('ابدأ التجميع (' + U.duration(W.buildMinutes(s)) + ')', 'build-go', { cls: 'primary big', disabled: blocked }) + '</div>' +
      '</div>';
  };
  UI.newBuild = (orderId) => ({ orderId: orderId || null, sel: { cooler: { src: 'new', id: 'cool_stock' } } });
  /* التجميعة المفتوحة: في المجمّع على الكمبيوتر أو في الورشة */
  const activeBuild = () => (UI.view.panel === 'computer' ? UI.view.pcBuild : UI.view.build);
  const dropBuild = () => {
    if (UI.view.panel === 'computer') { UI.view.pcBuild = null; UI.view.app = null; }
    else UI.view.build = null;
  };

  /* ---------- المخزن ---------- */
  UI.toolsView = (s) => '<ul class="rows">' + Object.entries(DATA.tools).map(([id, t]) =>
    '<li class="row" data-key="tl-' + id + '"><div><b>' + t.name + '</b><small>' + t.desc + '</small></div><div class="row-actions">' + (s.shop.tools[id] ? '<span class="tag good">عندك</span>' : D.btn(U.money(t.price), 'buy-tool', { arg: id, cls: 'small', disabled: !E.canPay(s, t.price) })) + '</div></li>').join('') + '</ul>';

  function stockView(s) {
    const cons = Object.entries(DATA.consumables).map(([id, c]) =>
      '<li class="row" data-key="u-' + id + '"><div><b>' + c.name + '</b><small>عندك ' + (s.inventory.use[id] || 0) + '</small></div><div class="row-actions">' + D.btn('اشتري ' + U.money(E.usePrice(s, id)), 'buy-use', { arg: id, cls: 'small', disabled: !E.canPay(s, E.usePrice(s, id)) }) + '</div></li>').join('');
    const parts = s.inventory.parts.map((x) => {
      const p = DATA.partById[x.id];
      return '<li class="row" data-key="' + x.uid + '"><div><b>' + p.name + '</b><small>' + DATA.cats[p.cat] + (x.used ? ' · مستعمل' : ' · جديد') + '</small></div><div class="row-actions">' + D.btn('بيعها ' + U.money(W.stockValue(s, x)), 'sell-part', { arg: x.uid, cls: 'small ghost' }) + '</div></li>';
    }).join('');
    return D.head('مستهلكات') + '<ul class="rows">' + cons + '</ul>' +
      D.head('قطع الغيار', D.btn('اشتري قطع', 'app', { arg: 'store', arg2: 'parts', cls: 'small' })) +
      (parts ? '<ul class="rows">' + parts + '</ul>' : D.empty('المخزن فاضي. القطع القديمة من التطوير والتصليح بتتجمع هنا.')) +
      D.head('أدوات الشغل') + UI.toolsView(s);
  }

  UI.screens.workshop = (s, view) => {
    if (view.build) return UI.builderView(s, view.build);
    const job = view.job && W.get(s, view.job);
    if (view.wtab === 'repair' && job) return bench(s, view, job);
    const repairs = s.workshop.jobs.filter((j) => (j.status === 'new' || j.status === 'ready') && !j.deviceId).length + s.devices.filter((d) => d.fault).length;
    const orders = s.workshop.orders.filter((o) => o.status === 'new').length;
    const tabs = D.tabs([['repair', 'صيانة', repairs], ['build', 'تجميع', orders], ['stock', 'المخزن']], view.wtab, 'wtab');
    return tabs + (view.wtab === 'build' ? orderList(s) : view.wtab === 'stock' ? stockView(s) : repairList(s));
  };

  /* ---------- الأوامر ---------- */
  const A = UI.actions;
  A.wtab = (id) => { UI.view.wtab = id; UI.view.job = null; UI.view.build = null; UI.changed(true); };
  A['job-open'] = (id) => { UI.view.job = id; UI.view.diag = null; UI.view.wtab = 'repair'; UI.changed(true); UI.scrollTop(); };
  A['job-back'] = () => { UI.view.job = null; UI.changed(true); };
  A['job-accept'] = (id) => {
    const isJob = !!W.get(UI.s, id);
    if (UI.result(W.accept(UI.s, id)) && isJob) A['job-open'](id);
  };
  A['job-reject'] = (id) => {
    const s = UI.s;
    const j = W.get(s, id) || W.order(s, id);
    if (!j) return;
    const drop = () => { if (UI.result(W.reject(UI.s, id))) { if (UI.view.job === id) UI.view.job = null; UI.changed(true); } };
    if (j.status === 'new') return drop();
    UI.confirm({ title: 'ترجّع الشغل لصاحبه؟', text: 'استلمته خلاص، فسمعتك هتتأثر شوية.', yes: 'رجّعه', tone: 'danger', onYes: drop });
  };
  A.test = (jobId, testId) => { if (UI.result(W.test(UI.s, jobId, testId))) UI.resume(); };
  A.diag = (id) => { UI.view.diag = id; UI.changed(true); };
  A.repair = (jobId, faultId, key) => {
    const [optKey, uid] = key.split('|');
    if (UI.result(W.repair(UI.s, jobId, faultId, optKey, uid || undefined))) { UI.view.diag = null; UI.resume(); }
  };
  A.deliver = (jobId, mode) => {
    if (UI.result(W.deliver(UI.s, jobId, mode))) { UI.view.job = null; UI.changed(true); }
  };
  A['build-open'] = (orderId) => {
    UI.view.build = UI.newBuild(orderId || null);
    UI.view.job = null;
    UI.view.wtab = 'build';
    UI.changed(true);
    UI.scrollTop();
  };
  A['build-close'] = () => { dropBuild(); UI.changed(true); };
  A['build-go'] = () => {
    const s = UI.s;
    const b = activeBuild();
    if (!b) return;
    const o = b.orderId ? W.order(s, b.orderId) : null;
    const cats = catsFor(o);
    const sel = Object.fromEntries(Object.entries(b.sel).filter(([c]) => cats.includes(c)));
    const r = b.orderId ? W.build(s, b.orderId, sel) : W.shopBuild(s, sel);
    if (UI.result(r)) { dropBuild(); UI.resume(); UI.changed(true); }
  };
  UI.changes.part = (value, cat) => {
    const b = activeBuild();
    if (!b) return;
    if (!value) delete b.sel[cat];
    else {
      const [src, key] = value.split(':');
      if (src === 'inv') {
        const item = UI.s.inventory.parts.find((x) => x.uid === key);
        if (item) b.sel[cat] = { src, id: item.id, uid: item.uid };
      } else b.sel[cat] = { src, id: key };
    }
    UI.changed(true);
  };
  A['buy-use'] = (id) => UI.result(W.buyUse(UI.s, id), 'اشتريت ' + DATA.consumables[id].name);
  A['sell-part'] = (uid) => UI.result(W.sellStock(UI.s, uid));
  A['buy-tool'] = (id) => UI.result(CS.Engine.buyTool(UI.s, id));
})(window);
