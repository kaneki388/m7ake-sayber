/* شخصيتك: الكيبورد والماوس واللمس، والمشي من غير ما تعدّي في الحيطان. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const RADIUS = 0.3;
  const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);

  /* دايرة قصاد صناديق: بيرجّع المكان بعد ما يزقّه برّه */
  G.collide = (x, z, colliders, radius) => {
    for (let pass = 0; pass < 3; pass++) {
      let hit = false;
      for (const c of colliders) {
        const nx = G.clamp(x, c.x0, c.x1), nz = G.clamp(z, c.z0, c.z1);
        const dx = x - nx, dz = z - nz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= radius * radius) continue;
        hit = true;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          x = nx + (dx / d) * radius;
          z = nz + (dz / d) * radius;
        } else {
          /* المركز جوه الصندوق: اطلع من أقرب ناحية */
          const sides = [[x - c.x0, c.x0 - radius, z], [c.x1 - x, c.x1 + radius, z], [z - c.z0, x, c.z0 - radius], [c.z1 - z, x, c.z1 + radius]];
          sides.sort((a, b) => a[0] - b[0]);
          x = sides[0][1];
          z = sides[0][2];
        }
      }
      if (!hit) break;
    }
    return [x, z];
  };

  G.createPlayer = (canvas, joystick) => {
    const doc = root.document;
    const keys = new Set();
    const stick = { x: 0, y: 0, id: null };
    let drag = null;
    const knob = joystick.querySelector('.stick');

    const P = {
      x: 0.6, z: -4.2, yaw: Math.PI, pitch: 0, floor: 0.08,
      moving: false, walked: 0, enabled: false,
      touch: !!(root.matchMedia && root.matchMedia('(pointer: coarse)').matches),
      locked: false,
      onTap: null, onTouch: null,

      set(x, z, yaw, pitch) {
        P.x = x; P.z = z;
        if (yaw != null) P.yaw = yaw;
        P.pitch = pitch || 0;
      },
      release() {
        if (doc.pointerLockElement && doc.exitPointerLock) doc.exitPointerLock();
        keys.clear();
        resetStick();
        drag = null;
      },
      lock() {
        if (P.touch || !canvas.requestPointerLock || doc.pointerLockElement) return;
        try {
          const r = canvas.requestPointerLock();
          if (r && r.catch) r.catch(() => {});
        } catch (e) { /* بعض المتصفحات بترفض، والسحب شغال برضه */ }
      },
      look(dx, dy) {
        P.yaw -= dx;
        P.pitch = G.clamp(P.pitch - dy, -1.25, 1.2);
      },

      update(dt, colliders) {
        P.moving = false;
        if (!P.enabled) return;
        let f = 0, s = 0, turn = 0;
        if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
        if (keys.has('KeyD')) s += 1;
        if (keys.has('KeyA')) s -= 1;
        if (keys.has('ArrowLeft')) turn += 1;
        if (keys.has('ArrowRight')) turn -= 1;
        P.yaw += turn * 2.2 * dt;
        const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
        let vf = f * (run ? 4.8 : 2.9), vs = s * (run ? 4 : 2.5);
        if (f && s) { vf *= 0.78; vs *= 0.78; }
        const mag = Math.hypot(stick.x, stick.y);
        if (mag > 0.12) {
          const k = Math.min(1, mag) * 3.6 / mag;
          vf = -stick.y * k;
          vs = stick.x * k * 0.85;
        }
        if (!vf && !vs) return;
        const sin = Math.sin(P.yaw), cos = Math.cos(P.yaw);
        const dx = (sin * vf - cos * vs) * dt, dz = (cos * vf + sin * vs) * dt;
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
        const ox = P.x, oz = P.z;
        for (let i = 0; i < steps; i++) {
          const [nx, nz] = G.collide(P.x + dx / steps, P.z + dz / steps, colliders, RADIUS);
          P.x = nx; P.z = nz;
        }
        const moved = Math.hypot(P.x - ox, P.z - oz);
        P.moving = moved > 0.002;
        P.walked += moved;
      },

      /* العين: ارتفاع الرصيف أو الشارع وهزّة المشي */
      eye(dt) {
        const target = Math.abs(P.z) > 3.55 ? 0.08 : 0;
        P.floor += (target - P.floor) * Math.min(1, (dt || 0.016) * 10);
        const bob = P.moving ? Math.sin(P.walked * 5.2) * 0.025 : 0;
        return [P.x, P.floor + 1.65 + bob, P.z];
      }
    };

    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target && e.target.tagName);
    root.addEventListener('keydown', (e) => {
      if (!P.enabled || typing(e) || !MOVE_KEYS.has(e.code)) return;
      keys.add(e.code);
      e.preventDefault();
    });
    root.addEventListener('keyup', (e) => keys.delete(e.code));
    root.addEventListener('blur', () => { keys.clear(); resetStick(); });

    doc.addEventListener('pointerlockchange', () => { P.locked = doc.pointerLockElement === canvas; });
    doc.addEventListener('mousemove', (e) => { if (P.locked && P.enabled) P.look(e.movementX * 0.0022, e.movementY * 0.0022); });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') setTouch(true);
      else if (e.pointerType === 'mouse') setTouch(false);
      if (!P.enabled) return;
      if (P.locked) { if (e.button === 0 && P.onTap) P.onTap(null); return; }
      if (drag) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: Date.now(), moved: 0, type: e.pointerType };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* مش مهم */ }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id || P.locked) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy));
      const k = (drag.type === 'touch' ? 4.4 : 3.4) / Math.max(360, Math.min(canvas.clientWidth, 900));
      if (P.enabled && drag.moved > 6) P.look(-dx * k, -dy * k);
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (e.type !== 'pointerup' || !P.enabled || d.moved > 10 || Date.now() - d.t > 450) return;
      if (d.type === 'mouse') P.lock();
      if (P.onTap) {
        const r = canvas.getBoundingClientRect();
        P.onTap({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, mouse: d.type === 'mouse' });
      }
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);

    function setTouch(v) {
      if (P.touch === v) return;
      P.touch = v;
      if (P.onTouch) P.onTouch(v);
    }

    function resetStick() {
      stick.x = stick.y = 0;
      stick.id = null;
      if (knob) knob.style.transform = '';
    }
    function moveStick(e) {
      const r = joystick.getBoundingClientRect();
      const max = r.width * 0.36;
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > max) { dx *= max / d; dy *= max / d; }
      stick.x = dx / max;
      stick.y = dy / max;
      if (knob) knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    }
    joystick.addEventListener('pointerdown', (e) => {
      if (!P.enabled || stick.id != null) return;
      e.preventDefault();
      stick.id = e.pointerId;
      try { joystick.setPointerCapture(e.pointerId); } catch (err) { /* مش مهم */ }
      moveStick(e);
    });
    joystick.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) moveStick(e); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) joystick.addEventListener(type, (e) => { if (e.pointerId === stick.id) resetStick(); });

    return P;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
