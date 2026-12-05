/* اللي مرسوم فوق العالم: أسامي الزباين وصبرهم، الفلوس اللي بتطير، والخريطة الصغيرة. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const M = G.M;
  const U = CS.U;

  const PLACES = [
    ['shop', 0, -10.5, '🕹️'], ['home', -12, 10, '🏠'], ['ahwa', 3, 8, '☕'], ['parts', -15, -8.5, '🔧'], ['clinic', -25, -8.5, '🩺'],
    ['mosque', -26, 10, '🕌'], ['fool', 10, -5.8, '🥙'], ['koshary', 16.5, -9, '🍲'], ['grill', 25.5, -9, '🍗'], ['park', 27, 10, '🌳'], ['kiosk', 14.2, 5.2, '🏪']
  ];
  const BLOCKS = [[-33, -13, -30, -6], [-30, -11, -20, -6], [-19, -10, -11, -6], [-11, -13, -6, -6], [6, -13, 7.5, -6], [13, -10, 20, -6], [21, -10, 30, -6], [30, -13, 33, -6], [7.5, -13, 12.5, -7.5],
    [-30, 6, -22, 13], [-22, 6, -18, 13], [-18, 6, -6, 13.5], [-6, 6, -3, 13], [-3, 6, 9, 10.3], [9, 6, 22, 13]];

  const O = {};
  let layer = null, map = null, ctx = null, mapAt = 0;
  const tags = new Map();
  let pops = [];

  O.places = Object.fromEntries(PLACES.map(([id, x, z]) => [id, { x, z }]));

  O.init = (labels, minimap) => {
    layer = labels;
    map = minimap;
    ctx = map.getContext('2d');
    CS.bus.on((type, e) => {
      if (type !== 'left') return;
      const Game = CS.Game3D;
      const s = CS.UI && CS.UI.s;
      if (!Game.ready || !s) return;
      const d = e.deviceId && s.devices.find((x) => x.id === e.deviceId);
      const slot = d && Game.world.stations.get(d.id);
      const st = slot ? G.Shop.station(slot, d) : { x: 0, z: -6.6 };
      let text = '', cls = 'good';
      if (e.total > 0) {
        text = (e.onCredit ? '📒 ' : '+ ') + U.money(e.total);
        if (e.onCredit) cls = 'credit';
      } else if (e.reason === 'done') { text = '🏃 مدفعش'; cls = 'bad'; }
      if (!text) return;
      O.popup(st.x, 1.75, st.z, text, cls, e.stars ? '★'.repeat(Math.round(e.stars)) : '');
    });
  };

  O.popup = (x, y, z, text, cls, sub) => {
    if (!layer) return;
    const el = layer.ownerDocument.createElement('div');
    el.className = 'pop ' + (cls || 'good');
    el.textContent = text;
    if (sub) { const s = el.ownerDocument.createElement('small'); s.textContent = sub; el.appendChild(s); }
    el.style.display = 'none';
    layer.appendChild(el);
    pops.push({ x, y, z, el, age: 0 });
    if (pops.length > 8) pops.shift().el.remove();
  };

  O.clear = () => {
    for (const t of tags.values()) t.el.remove();
    tags.clear();
    for (const p of pops) p.el.remove();
    pops = [];
  };

  function visible(c, x, y, z, dist) {
    const dx = x - c.eye[0], dy = y - c.eye[1], dz = z - c.eye[2], l = Math.hypot(dx, dy, dz) || 1;
    const dir = [dx / l, dy / l, dz / l];
    for (const w of c.colliders) {
      if (w.wall && G.rayBox(c.eye, dir, { x0: w.x0, y0: 0, z0: w.z0, x1: w.x1, y1: w.h, z1: w.z1 }) < dist - 0.35) return false;
    }
    return true;
  }

  function collect(s, c) {
    const Game = CS.Game3D;
    const out = [];
    const add = (key, x, y, z, cls, html, max) => {
      const d = Math.hypot(x - c.eye[0], z - c.eye[2]);
      if (d < (max || 11) && d > 0.5) out.push({ key, x, y, z, d, cls, html });
    };
    for (const a of Game.actors.customers.values()) {
      const cu = s.customers.list.find((x) => x.id === a.id);
      if (!cu || a.mode === 'leaving') continue;
      const g = CS.DATA.gameById[cu.game];
      const seated = a.mode === 'seated';
      let html, cls = 'tag ';
      if (cu.state === 'wait') {
        const p = G.clamp(cu.patience / (cu.patienceMax || 1), 0, 1);
        cls += 'wait' + (p < 0.35 ? ' low' : '') + (c.followId === cu.id ? ' follow' : '');
        html = '<b>' + U.esc(cu.name) + '</b><span>' + g.icon + ' ' + U.esc(g.name) + '</span><i><u style="width:' + Math.round(p * 100) + '%"></u></i>';
      } else {
        cls += 'play' + (cu.issue ? ' issue' : '');
        const issue = { net: '📵', lag: '🐌', hot: '🥵', dirty: '🧹', price: '💸' }[cu.issue] || '';
        html = '<b>' + U.esc(cu.name) + ' ' + issue + '</b><span>' + g.icon + ' فاضل ' + Math.max(0, cu.left) + ' د</span>';
      }
      add('c' + cu.id, a.x, seated ? 1.82 : 0.08 + 1.98 * a.look.height, a.z, cls, html);
    }
    for (const a of Game.actors.clients.values()) {
      if (a.mode === 'leaving') continue;
      const what = a.type === 'order' ? '🛒 عايز تجميعة' : a.status === 'ready' ? '📦 جاي يستلم' : '🧰 جهازه عطلان';
      add('k' + a.id, a.x, 2.1, a.z, 'tag client', '<b>' + U.esc(a.name) + '</b><span>' + what + '</span>');
    }
    for (const n of Game.actors.npcs) {
      if (n.on) add('n' + n.id, n.x, n.pose === 'sit' || n.pose === 'tea' ? 1.65 : 2.0, n.z, 'tag npc', '<b>' + U.esc(n.name) + '</b>', 5);
    }
    const follow = c.followId && s.customers.list.find((x) => x.id === c.followId);
    for (const d of s.devices) {
      const slot = Game.world.stations.get(d.id);
      if (!slot || c.eye[2] > -5.5) continue;
      const st = G.Shop.station(slot, d);
      const [x, z] = G.Shop.toWorld(st, 0, d.kind === 'console' ? 1.6 : 0.8);
      if (d.fault) add('d' + d.id, x, 1.62, z, 'tag bad', '<b>⚠️ ' + U.esc(d.name) + ' عطلان</b>', 9);
      else if (follow && !d.seat && CS.Devices.canRun(s, d, follow.game)) add('d' + d.id, x, 1.7, z, 'tag ok', '<b>' + U.esc(d.name) + '</b><span>' + U.money(CS.Devices.price(s, d)) + ' الساعة</span>', 20);
    }
    return out.sort((a, b) => a.d - b.d).slice(0, 14);
  }

  O.frame = (s, c) => {
    if (!layer) return;
    const Game = CS.Game3D;
    const w = layer.clientWidth, h = layer.clientHeight;
    const seen = new Set();
    if (c) {
      for (const t of collect(s, c)) {
        const p = M.project(Game.renderer.viewProj, t.x, t.y, t.z);
        if (!p || p.x < -0.1 || p.x > 1.1 || p.y < -0.1 || p.y > 1.1 || !visible(c, t.x, t.y, t.z, t.d)) continue;
        let tag = tags.get(t.key);
        if (!tag) {
          tag = { el: layer.ownerDocument.createElement('div'), html: '' };
          layer.appendChild(tag.el);
          tags.set(t.key, tag);
        }
        if (tag.html !== t.html) { tag.el.innerHTML = t.html; tag.html = t.html; }
        if (tag.el.className !== t.cls) tag.el.className = t.cls;
        const k = G.clamp(1.18 - t.d * 0.05, 0.68, 1);
        tag.el.style.transform = 'translate(' + (p.x * w).toFixed(1) + 'px,' + (p.y * h).toFixed(1) + 'px) translate(-50%,-100%) scale(' + k.toFixed(2) + ')';
        tag.el.style.zIndex = String(100 - Math.round(t.d * 4));
        seen.add(t.key);
      }
    }
    for (const [key, tag] of tags) if (!seen.has(key)) { tag.el.remove(); tags.delete(key); }
    for (let i = pops.length - 1; i >= 0; i--) {
      const pop = pops[i];
      pop.age += c ? c.dt : 0.016;
      if (pop.age > 2.6) { pop.el.remove(); pops.splice(i, 1); continue; }
      const p = c && M.project(Game.renderer.viewProj, pop.x, pop.y + pop.age * 0.35, pop.z);
      const on = p && p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1;
      /* لو مش قدامك، الفلوس تبان فوق عشان متفوتكش */
      const sx = on ? p.x * w : w * 0.5, sy = on ? p.y * h : h * 0.3 - pop.age * 24 + i * 26;
      pop.el.style.display = '';
      pop.el.style.opacity = String(Math.min(1, (2.6 - pop.age) * 1.6));
      pop.el.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-50%)';
    }
    if (c && c.time - mapAt > 0.09) { mapAt = c.time; minimap(s, c); }
  };

  function minimap(s, c) {
    const W = map.width, H = map.height;
    if (!W || !map.offsetParent) return;
    const X = (x) => ((x + 33) / 66) * W;
    const Z = (z) => ((z + 25) / 41) * H;
    const rect = (x0, z0, x1, z1, color) => { ctx.fillStyle = color; ctx.fillRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0)); };
    ctx.clearRect(0, 0, W, H);
    rect(-33, -25, 33, 16, 'rgba(16,22,34,.78)');
    rect(-33, -6, 33, 6, '#8d877b');
    rect(-33, -3.5, 33, 3.5, '#45474d');
    for (const [x0, z0, x1, z1] of BLOCKS) rect(x0 + 0.2, z0, x1 - 0.2, z1, '#5d5649');
    rect(-6, G.Shop.BACK[s.shop.level], 6, -6, '#2158c4');
    rect(22, 6, 32, 13.8, '#3d6b34');
    ctx.font = Math.round(H * 0.1) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [, x, z, icon] of PLACES) ctx.fillText(icon, X(x), Z(z));
    const goal = CS.Interact && CS.Interact.goalPoint(s);
    if (goal) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(X(goal.x), Z(goal.z), H * (0.055 + 0.018 * Math.sin(c.time * 6)), 0, Math.PI * 2);
      ctx.stroke();
    }
    const yaw = c.view.yaw;
    const px = X(c.eye[0]), py = Z(c.eye[2]);
    const dx = Math.sin(yaw), dz = Math.cos(yaw);
    const r = H * 0.065;
    ctx.fillStyle = '#4dffa0';
    ctx.strokeStyle = '#08130c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + dx * r, py + dz * r);
    ctx.lineTo(px - dx * r * 0.7 + dz * r * 0.65, py - dz * r * 0.7 - dx * r * 0.65);
    ctx.lineTo(px - dx * r * 0.3, py - dz * r * 0.3);
    ctx.lineTo(px - dx * r * 0.7 - dz * r * 0.65, py - dz * r * 0.7 + dx * r * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  CS.Overlay = O;
})(typeof globalThis !== 'undefined' ? globalThis : window);
