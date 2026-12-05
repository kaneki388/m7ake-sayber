/* حياتك: صحتك وأكلك ونومك، وأهلك وأصحابك، والأنشطة. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const { U, D, DATA, Cal, Life: L, Workshop: W } = CS;
  const UI = CS.UI;
  const esc = U.esc;

  UI.NEEDS = [
    ['energy', '⚡', 'طاقة', 'النوم بيرجّعها، والقهوة بتسندك شوية'],
    ['food', '🍽️', 'شبع', 'لو جعت قوي صحتك ومزاجك بينزلوا'],
    ['health', '❤️', 'صحة', 'أكل كويس ونوم، ولو تعبت روح للدكتورة'],
    ['mood', '🙂', 'مزاج', 'الوقفة الطويلة في المحل بتقلّله']
  ];
  const BONDS = [
    ['family', '👨‍👩‍👦', 'العيلة', 'متنساش تعدّي عليهم'],
    ['friends', '🎲', 'الأصحاب', 'قعدة القهوة بتفرق']
  ];
  const FX = { energy: 'طاقة', food: 'شبع', health: 'صحة', mood: 'مزاج', family: 'العيلة', friends: 'أصحاب' };
  /* كل حاجة بتتعمل في مكانها في الحتة */
  const WHERE = [
    ['🥙', 'عربية الفول والكشري والكبابجي', 'أكل من الشارع، قدّام المحل على إيدك الشمال وإنت خارج'],
    ['🏠', 'البيت', 'غدا مع أمك، قعدة العيلة، النوم، والكورس والشغل من اللابتوب'],
    ['☕', 'القهوة', 'شاي، وقعدة مع الأصحاب بالليل'],
    ['🌳', 'الجنينة', 'تمشية ورياضة'],
    ['🩺', 'العيادة', 'كشف وعلاج من 10 لـ 10'],
    ['🕌', 'الجامع', 'صلاة ووقت هادي'],
    ['🥤', 'البوفيه في محلك', 'شاي وقهوة وإندومي من بضاعتك']
  ];

  UI.needRows = (s, list, hints) => list.map(([k, icon, name, hint]) => {
    const v = s.player[k];
    return '<div class="need-row" data-key="n-' + k + '"><span aria-hidden="true">' + icon + '</span><b>' + name + '</b>' + D.bar(v, null, name) + '<output>' + Math.round(v) + '</output>' + (hints ? '<small>' + hint + '</small>' : '') + '</div>';
  }).join('');

  function effects(s, a) {
    const out = [];
    for (const [k, v] of Object.entries(a.fx)) out.push('<span class="' + (v > 0 ? 'good' : 'bad') + '">' + U.signed(v) + ' ' + FX[k] + '</span>');
    if (a.xp) out.push('<span class="good">خبرة صيانة</span>');
    if (a.pay) out.push('<span class="good">' + a.pay[0] + ' لـ ' + a.pay[1] + ' ج</span>');
    return out.join('');
  }

  UI.activityCard = (s, id) => {
    const a = DATA.activities[id];
    const why = L.check(s, id);
    const cost = a.stock ? 'من البوفيه (عندك ' + s.shop.buffet[a.stock].stock + ')' : a.cost ? U.money(a.cost) : 'ببلاش';
    return '<button type="button" class="act-card" data-key="a-' + id + '" data-act="activity" data-arg="' + id + '"' + (why || s.player.activity ? ' disabled' : '') + '>' +
      '<span class="act-icon" aria-hidden="true">' + a.icon + '</span><span class="act-text"><b>' + a.name + '</b><small>' + U.duration(a.min) + ' · ' + cost + '</small>' +
      '<span class="fx">' + effects(s, a) + '</span>' + (why ? '<small class="bad">' + why + '</small>' : '') + '</span></button>';
  };

  /* اختيارات النوم على السرير */
  function sleep(s) {
    const busy = !!s.player.activity;
    const why = L.check(s, 'sleep');
    const tod = Cal.tod(s.time.minute);
    const until = (h) => U.duration(U.clamp(L.minutesUntil(s, h), 60, 14 * 60));
    const wakeBtn = (h, label) => D.btn('<span>' + label + '</span><small>' + until(h) + '</small>', 'sleep', { arg: 'wake', arg2: h, cls: 'tile', disabled: busy || !!why });
    return '<div class="sleep"><div class="sleep-grid">' + wakeBtn(8, '🛏️ لحد 8 الصبح') + wakeBtn(10, '🛏️ لحد 10 الصبح') +
      D.btn('<span>🛏️ 6 ساعات</span><small>' + (tod >= 6 * 60 && tod < 20 * 60 ? 'قيلولة طويلة' : 'نوم خفيف') + '</small>', 'sleep', { arg: 'hours', arg2: 6, cls: 'tile', disabled: busy || !!why }) +
      '</div>' + (why ? '<p class="note">' + why + '</p>' : '') +
      (s.staff.employee ? '' : '<p class="note">من غير موظف، المحل هيتقفل وإنت نايم.</p>') + '</div>';
  }
  UI.sheets.sleep = (s) => ({ title: '🛏️ سريرك', sub: 'طاقتك دلوقتي ' + Math.round(s.player.energy) + ' من 100', body: sleep(s) });

  /* «حالتي» في الموبايل */
  UI.meView = (s) => {
    const p = s.player;
    const mood = p.mood >= 70 ? '😄' : p.mood >= 45 ? '🙂' : p.mood >= 25 ? '😕' : '😩';
    const done = s.goals.tutorial;
    const steps = CS.Interact.TUTORIAL;
    const left = steps.filter((t) => !done[t.key]);
    const tutorial = left.length ? D.head('أول خطواتك', '<span class="dim">' + (steps.length - left.length) + ' من ' + steps.length + '</span>') +
      '<ol class="checklist">' + steps.map((t) => '<li class="' + (done[t.key] ? 'done' : '') + '">' + t.text + '</li>').join('') + '</ol>' : '';
    const where = D.head('تعمل إيه فين') + '<ul class="rows">' + WHERE.map(([icon, name, hint]) => '<li class="row" data-key="w-' + name + '"><div><b>' + icon + ' ' + name + '</b><small>' + hint + '</small></div></li>').join('') + '</ul>';
    const log = s.log.length ? D.head('اللي حصل') + '<ul class="log">' + s.log.slice(0, 12).map((x) => '<li class="' + x.tone + '"><time>' + Cal.timeLabel(Cal.tod(x.t)) + '</time><span>' + esc(x.text) + '</span></li>').join('') + '</ul>' : '';
    return '<section class="me">' +
      '<div class="me-head"><span class="me-face" aria-hidden="true">' + mood + '</span><div><h2>' + esc(p.name) + '</h2><small>صاحب ' + esc(s.shop.name) + ' · صيانة مستوى ' + W.level(s) + '</small></div></div>' +
      '<div class="need-list">' + UI.needRows(s, UI.NEEDS, true) + '</div>' +
      '<div class="need-list bonds">' + UI.needRows(s, BONDS, true) + '</div></section>' + tutorial + where + log;
  };

  const A = UI.actions;
  /* لو اتحركت برّه المحل بنفسك يبقى سايبه بمزاجك، غير كده بنسألك تقفل */
  function attempt(id, opts) {
    const s = UI.s;
    const o = Object.assign({}, opts);
    if (s.player.loc === 'out' && id !== 'sleep') o.keepOpen = true;
    const r = L.doActivity(s, id, o);
    if (r.needsClose) {
      const n = CS.Customers.playing(s).length;
      UI.confirm({
        title: id === 'sleep' ? 'تقفل وتروّح تنام؟' : 'تقفل المحل وتخرج؟',
        text: 'مفيش موظف في ورديته دلوقتي، فالمحل هيتقفل' + (n ? '، واللي بيلعب (' + n + ') هيدفع ويمشي.' : '.'),
        yes: 'اقفل وروح',
        onYes: () => attempt(id, Object.assign({}, opts, { closeShop: true }))
      });
      return false;
    }
    if (!UI.result(r)) return false;
    UI.closeAll();
    UI.resume();
    const a = s.player.activity;
    if (a && a.away && s.shop.open && !L.employeeOnDuty(s)) UI.toast('⚠️ المحل مفتوح ومفيش حد فيه غيرك', 'warn');
    return true;
  }
  UI.attempt = attempt;
  A.activity = (id) => attempt(id, {});
  A.sleep = (mode, value) => attempt('sleep', mode === 'wake' ? { wake: Number(value) } : { hours: Number(value) });
})(window);
