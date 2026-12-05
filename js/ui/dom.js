/* أدوات الواجهة: تحديث الشاشة من غير ما العناصر تتبدل، ومكونات صغيرة مشتركة. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const U = CS.U;

  const D = {};
  D.esc = U.esc;

  /* نحدّث العناصر الموجودة بدل ما نمسحها، عشان الضغطات والسكرول ميضيعوش */
  function sameKind(a, b) {
    return a.nodeType === b.nodeType && (a.nodeType !== 1 || a.tagName === b.tagName);
  }
  const keyOf = (n) => (n && n.nodeType === 1 ? n.getAttribute('data-key') : null);

  function morphNode(a, b) {
    if (a.nodeType === 3 || a.nodeType === 8) {
      if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue;
      return;
    }
    /* القايمة المفتوحة مبنلمسهاش عشان متتقفلش في إيد اللاعب */
    if (a.tagName === 'SELECT') {
      if (a === document.activeElement && !a._fresh) return;
      a._fresh = false;
    }
    for (const attr of Array.from(a.attributes)) if (!b.hasAttribute(attr.name)) a.removeAttribute(attr.name);
    for (const attr of Array.from(b.attributes)) if (a.getAttribute(attr.name) !== attr.value) a.setAttribute(attr.name, attr.value);
    const tag = a.tagName;
    if (tag === 'TEXTAREA') {
      if (a !== document.activeElement && a.value !== b.textContent) a.value = b.textContent;
      return;
    }
    if (tag === 'INPUT') {
      if (a.type === 'checkbox' || a.type === 'radio') a.checked = b.hasAttribute('checked');
      else if (a.type !== 'file' && a !== document.activeElement && b.hasAttribute('value')) a.value = b.getAttribute('value');
      return;
    }
    morphChildren(a, b);
    if (tag === 'SELECT') {
      const sel = b.querySelector('option[selected]');
      a.value = sel ? sel.getAttribute('value') : '';
    }
  }

  function morphChildren(from, to) {
    const next = Array.from(to.childNodes);
    const keyed = new Map();
    for (const n of Array.from(from.childNodes)) {
      const k = keyOf(n);
      if (k) keyed.set(k, n);
    }
    for (let i = 0; i < next.length; i++) {
      const b = next[i];
      const k = keyOf(b);
      let a = from.childNodes[i];
      if (k) {
        const m = keyed.get(k);
        if (m && sameKind(m, b)) {
          if (m !== a) from.insertBefore(m, a || null);
          morphNode(m, b);
        } else from.insertBefore(b.cloneNode(true), a || null);
        continue;
      }
      if (a && !keyOf(a) && sameKind(a, b)) morphNode(a, b);
      else if (a && keyOf(a)) from.insertBefore(b.cloneNode(true), a);
      else if (a) from.replaceChild(b.cloneNode(true), a);
      else from.appendChild(b.cloneNode(true));
    }
    while (from.childNodes.length > next.length) from.removeChild(from.lastChild);
  }

  D.morph = (el, html) => {
    const t = document.createElement('template');
    t.innerHTML = html;
    morphChildren(el, t.content);
  };

  /* ---------- مكونات ---------- */
  D.btn = (label, act, opts) => {
    const o = opts || {};
    const attrs = [
      'type="button"',
      'class="btn' + (o.cls ? ' ' + o.cls : '') + '"',
      'data-act="' + act + '"'
    ];
    if (o.arg != null) attrs.push('data-arg="' + D.esc(o.arg) + '"');
    if (o.arg2 != null) attrs.push('data-arg2="' + D.esc(o.arg2) + '"');
    if (o.arg3 != null) attrs.push('data-arg3="' + D.esc(o.arg3) + '"');
    if (o.disabled) attrs.push('disabled');
    if (o.title) attrs.push('title="' + D.esc(o.title) + '"');
    if (o.key) attrs.push('data-key="' + D.esc(o.key) + '"');
    if (o.aria) attrs.push('aria-label="' + D.esc(o.aria) + '"');
    if (o.pressed != null) attrs.push('aria-pressed="' + (o.pressed ? 'true' : 'false') + '"');
    return '<button ' + attrs.join(' ') + '>' + label + '</button>';
  };

  D.bar = (value, tone, label) => {
    const v = Math.max(0, Math.min(100, value));
    const t = tone || (v < 25 ? 'bad' : v < 50 ? 'warn' : 'good');
    return '<div class="bar ' + t + '" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(v) + '"' + (label ? ' aria-label="' + D.esc(label) + '"' : '') + '><i style="width:' + v.toFixed(1) + '%"></i></div>';
  };

  D.toggle = (on, act, label, hint, arg) =>
    '<button type="button" class="switch' + (on ? ' on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" data-act="' + act + '"' + (arg != null ? ' data-arg="' + D.esc(arg) + '"' : '') + '>' +
    '<span class="knob" aria-hidden="true"></span><span class="switch-text"><b>' + label + '</b>' + (hint ? '<small>' + hint + '</small>' : '') + '</span></button>';

  D.tabs = (list, current, act) =>
    '<div class="tabs" role="tablist">' +
    list.map(([id, label, badge]) => '<button type="button" role="tab" aria-selected="' + (id === current) + '" class="tab' + (id === current ? ' on' : '') + '" data-act="' + act + '" data-arg="' + id + '">' + label + (badge ? '<em class="badge">' + badge + '</em>' : '') + '</button>').join('') +
    '</div>';

  D.empty = (text, action) => '<div class="empty"><p>' + text + '</p>' + (action || '') + '</div>';

  D.kv = (k, v) => '<div class="kv"><span>' + k + '</span><b>' + v + '</b></div>';

  D.stars = (v) => {
    const full = Math.round(v);
    return '<span class="stars" aria-label="' + v.toFixed(1) + ' من 5">' + '★'.repeat(full) + '<span class="dim">' + '★'.repeat(5 - full) + '</span></span>';
  };

  D.price = (v) => '<span class="money">' + U.money(v) + '</span>';
  D.chip = (text, tone, act, arg, arg2) =>
    act
      ? '<button type="button" class="chip ' + (tone || '') + '" data-act="' + act + '"' + (arg != null ? ' data-arg="' + D.esc(arg) + '"' : '') + (arg2 != null ? ' data-arg2="' + D.esc(arg2) + '"' : '') + '>' + text + '</button>'
      : '<span class="chip ' + (tone || '') + '">' + text + '</span>';
  /* عنوان قسم ومعاه حاجة صغيرة على الناحية التانية */
  D.head = (title, side) => '<div class="head"><h2>' + title + '</h2>' + (side ? '<div class="head-side">' + side + '</div>' : '') + '</div>';
  D.stepper = (value, act, arg, step, label) =>
    '<div class="stepper" role="group" aria-label="' + D.esc(label || '') + '">' +
    D.btn('−', act, { arg, arg2: -step, cls: 'sq', aria: 'قلّل ' + (label || '') }) +
    '<output>' + value + '</output>' +
    D.btn('+', act, { arg, arg2: step, cls: 'sq', aria: 'زوّد ' + (label || '') }) +
    '</div>';

  /* سجل الأوامر والشاشات، كل ملف واجهة بيضيف فيه */
  CS.UI = { actions: {}, changes: {}, sheets: {}, screens: {}, view: {} };
  CS.D = D;
})(window);
