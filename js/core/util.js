/* أدوات مساعدة مشتركة. كل ملفات الأساس بتشتغل من غير DOM عشان تتختبر في Node. */
(function (root) {
  'use strict';
  const CS = root.CS || (root.CS = {});

  const U = {};

  U.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* مولد عشوائي له بذرة محفوظة في اللعبة (mulberry32) */
  U.rand = (s) => {
    s.rng = (s.rng + 0x6d2b79f5) | 0;
    let t = s.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  U.randInt = (s, a, b) => a + Math.floor(U.rand(s) * (b - a + 1));
  U.randRange = (s, a, b) => a + U.rand(s) * (b - a);
  U.chance = (s, p) => U.rand(s) < p;
  U.pick = (s, arr) => arr[Math.floor(U.rand(s) * arr.length)];
  U.weighted = (s, pairs) => {
    let total = 0;
    for (const [, w] of pairs) total += Math.max(0, w);
    if (total <= 0) return pairs.length ? pairs[0][0] : null;
    let r = U.rand(s) * total;
    for (const [item, w] of pairs) {
      r -= Math.max(0, w);
      if (r < 0) return item;
    }
    return pairs[pairs.length - 1][0];
  };

  /* رقم ثابت لكل (يوم، مفتاح) من غير ما يغيّر حالة العشوائية */
  U.hash01 = (a, b) => {
    let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  const LRM = '‎';
  U.num = (n) => {
    const v = Math.round(n);
    const s = Math.abs(v).toLocaleString('en-US');
    return v < 0 ? LRM + '-' + s : s;
  };
  U.money = (n) => U.num(n) + ' ج';
  U.signed = (n) => (n >= 0 ? LRM + '+' : '') + U.num(n);
  U.round5 = (n) => Math.round(n / 5) * 5;
  U.round50 = (n) => Math.round(n / 50) * 50;
  U.pct = (v) => Math.round(v) + '%';

  /* العدد والمعدود: يوم، يومين، 3 أيام، 11 يوم */
  const NOUNS = {
    day: ['يوم', 'يومين', 'أيام'],
    hour: ['ساعة', 'ساعتين', 'ساعات'],
    minute: ['دقيقة', 'دقيقتين', 'دقايق'],
    customer: ['زبون', 'زبونين', 'زباين'],
    device: ['جهاز', 'جهازين', 'أجهزة'],
    review: ['رأي', 'رأيين', 'آراء'],
    bill: ['فاتورة', 'فاتورتين', 'فواتير']
  };
  U.count = (n, noun) => {
    const [one, two, few] = NOUNS[noun];
    if (n === 1) return noun === 'review' ? 'رأي واحد' : one + (noun === 'hour' || noun === 'minute' || noun === 'bill' ? ' واحدة' : ' واحد');
    if (n === 2) return two;
    return U.num(n) + ' ' + (n >= 3 && n <= 10 ? few : one);
  };
  U.duration = (min) => {
    min = Math.max(0, Math.round(min));
    const mins = (m) => (m === 1 ? 'دقيقة' : U.count(m, 'minute'));
    if (min < 60) return mins(min);
    const h = Math.floor(min / 60);
    const m = min % 60;
    const hs = h === 1 ? 'ساعة' : U.count(h, 'hour');
    return m ? hs + ' و' + mins(m) : hs;
  };

  U.nextId = (s, prefix) => {
    s.idSeq = (s.idSeq || 0) + 1;
    return prefix + s.idSeq;
  };

  U.esc = (str) =>
    String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  U.sum = (arr, f) => arr.reduce((t, x) => t + (f ? f(x) : x), 0);

  /* ناقل أحداث بسيط بين محرك اللعبة والواجهة */
  const listeners = [];
  CS.bus = {
    muted: false,
    on(fn) { listeners.push(fn); },
    emit(type, data) { if (!this.muted) for (const fn of listeners) fn(type, data || {}); },
    clear() { listeners.length = 0; }
  };

  CS.U = U;
})(typeof globalThis !== 'undefined' ? globalThis : window);
