/* الخامات المتكررة (لون + بروز + لمعة) وأطلس التفاصيل (الوشوش والكيبورد والنيون)، كله مرسوم بالكود */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;

  const canvas = (w, h) => {
    const c = root.document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const rnd = (seed) => { let n = 0; return () => G.noise(seed, n++); };

  /* ضوضاء ناعمة بتتكرر من غير فاصل: px × py خلية على المربع كله */
  function noise(size, px, py, seed) {
    const lat = new Float32Array(px * py);
    for (let i = 0; i < lat.length; i++) lat[i] = G.noise(seed, i);
    const out = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * py, y0 = gy | 0, y1 = (y0 + 1) % py;
      let fy = gy - y0;
      fy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * px, x0 = gx | 0, x1 = (x0 + 1) % px;
        let fx = gx - x0;
        fx = fx * fx * (3 - 2 * fx);
        const a = lat[y0 * px + x0] + (lat[y0 * px + x1] - lat[y0 * px + x0]) * fx;
        const b = lat[y1 * px + x0] + (lat[y1 * px + x1] - lat[y1 * px + x0]) * fx;
        out[y * size + x] = a + (b - a) * fy;
      }
    }
    return out;
  }

  /* fn بتملى [أحمر، أخضر، أزرق، ارتفاع، خشونة] لكل بكسل */
  function build(size, depth, fn) {
    const color = canvas(size, size), surf = canvas(size, size);
    const cc = color.getContext('2d'), sc = surf.getContext('2d');
    const img = cc.createImageData(size, size), out = sc.createImageData(size, size);
    const H = new Float32Array(size * size), R = new Float32Array(size * size);
    const v = [0, 0, 0, 0, 0];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x;
      fn(x, y, i, v);
      img.data[i * 4] = v[0]; img.data[i * 4 + 1] = v[1]; img.data[i * 4 + 2] = v[2]; img.data[i * 4 + 3] = 255;
      H[i] = v[3];
      R[i] = v[4];
    }
    cc.putImageData(img, 0, 0);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const dx = (H[y * size + ((x + 1) % size)] - H[y * size + ((x + size - 1) % size)]) * depth * 0.5;
      const dy = (H[((y + 1) % size) * size + x] - H[((y + size - 1) % size) * size + x]) * depth * 0.5;
      const l = Math.hypot(dx, dy, 1);
      out.data[i * 4] = (-dx / l * 0.5 + 0.5) * 255;
      out.data[i * 4 + 1] = (-dy / l * 0.5 + 0.5) * 255;
      out.data[i * 4 + 2] = clamp01(R[i]) * 255;
      out.data[i * 4 + 3] = 255;
    }
    sc.putImageData(out, 0, 0);
    return { color, surf };
  }
  const set = (v, r, g, b, h, rough) => { v[0] = r; v[1] = g; v[2] = b; v[3] = h; v[4] = rough; };
  /* رسم على كانفاس بيتكرر من الناحيتين، ونرجّع البكسلات */
  function painted(size, draw) {
    const c = canvas(size, size);
    const x = c.getContext('2d');
    draw(x, (fn) => { for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { x.save(); x.translate(ox, oy); fn(); x.restore(); } });
    return x.getImageData(0, 0, size, size).data;
  }
  /* بُعد النقطة عن حافة أقرب بلاطة في شبكة */
  const edge = (x, y, w, h) => Math.min(x, w - x, y, h - y);

  const MAKERS = {
    /* بلاط موزايكو: 4 بلاطات 60 سم */
    terrazzo() {
      const S = 512;
      const base = painted(S, (c, wrap) => {
        c.fillStyle = '#c6bfb0';
        c.fillRect(0, 0, S, S);
        const r = rnd(5);
        const cols = ['#9a9081', '#8c979a', '#e6e1d5', '#a98675', '#6f695f', '#d9d2c2', '#b3aa98'];
        for (let i = 0; i < 2600; i++) {
          const x = r() * S, y = r() * S, s = 1 + r() * r() * 7, col = cols[Math.floor(r() * cols.length)], rot = r() * 6.3;
          const draw = () => {
            c.fillStyle = col;
            c.beginPath();
            for (let k = 0; k < 5; k++) {
              const a = rot + k * 1.26, rr = s * (0.55 + G.noise(i, k) * 0.65);
              c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
            }
            c.fill();
          };
          if (x < 10 || x > S - 10 || y < 10 || y > S - 10) wrap(draw);
          else draw();
        }
      });
      const a = noise(S, 8, 8, 21), b = noise(S, 64, 64, 22);
      return build(S, 1.4, (x, y, i, v) => {
        const tx = x % 256, ty = y % 256, d = edge(tx, ty, 256, 256);
        const tint = (G.noise((x / 256) | 0, ((y / 256) | 0) + 7) - 0.5) * 9 + (a[i] - 0.5) * 12 + (b[i] - 0.5) * 5;
        if (d < 1.6) set(v, 138, 130, 118, 0, 0.75);
        else set(v, base[i * 4] + tint, base[i * 4 + 1] + tint, base[i * 4 + 2] + tint, smooth(1.4, 4.5, d), 0.13 + b[i] * 0.1 + a[i] * 0.05);
      });
    },
    asphalt() {
      const S = 512;
      const cracks = painted(S, (c, wrap) => {
        c.fillStyle = '#000';
        c.fillRect(0, 0, S, S);
        const r = rnd(31);
        c.strokeStyle = '#fff';
        for (let n = 0; n < 5; n++) {
          let x = r() * S, y = r() * S, ang = r() * 6.3;
          const pts = [[x, y]];
          for (let k = 0; k < 24; k++) { ang += (r() - 0.5) * 1.1; x += Math.cos(ang) * 8; y += Math.sin(ang) * 8; pts.push([x, y]); }
          wrap(() => { c.lineWidth = 1.2; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.stroke(); });
        }
      });
      const grain = noise(S, 256, 256, 6), mid = noise(S, 48, 48, 7), big = noise(S, 5, 5, 8);
      return build(S, 2.2, (x, y, i, v) => {
        const sp = G.noise(i, 99);
        let k = 66 + (grain[i] - 0.5) * 34 + (mid[i] - 0.5) * 14 + (big[i] - 0.5) * 18;
        if (sp > 0.975) k += 34; else if (sp < 0.03) k -= 22;
        const cr = cracks[i * 4] / 255;
        k -= cr * 26;
        set(v, k, k, k + 3, grain[i] * 0.8 + (sp > 0.975 ? 0.5 : 0) - cr * 1.2, 0.9 - smooth(0.62, 0.8, big[i]) * 0.18);
      });
    },
    /* بلاط رصيف متشابك */
    pavers() {
      const S = 512;
      const grain = noise(S, 192, 192, 9), big = noise(S, 7, 7, 10);
      return build(S, 3, (x, y, i, v) => {
        const row = (y / 32) | 0, sx = (x + (row % 2) * 32) % S, col = (sx / 64) | 0;
        const d = edge(sx % 64, y % 32, 64, 32);
        const red = ((row >> 1) + col) % 3 === 0;
        const k = (G.noise(col, row + 40) - 0.5) * 26 + (grain[i] - 0.5) * 22 + (big[i] - 0.5) * 20;
        if (d < 1.7) set(v, 116 + k * 0.4, 104 + k * 0.4, 88 + k * 0.3, 0, 0.95);
        else {
          const c = red ? [168, 108, 90] : [168, 161, 148];
          set(v, c[0] + k, c[1] + k, c[2] + k, smooth(1.6, 6, d) * 1.6 + grain[i] * 0.35, 0.82);
        }
      });
    },
    /* سيراميك لامع 50 سم */
    tiles() {
      const S = 512;
      const w1 = noise(S, 6, 6, 41), w2 = noise(S, 24, 24, 42), fine = noise(S, 128, 128, 43);
      return build(S, 1.6, (x, y, i, v) => {
        const d = edge(x % 256, y % 256, 256, 256);
        const vein = Math.pow(1 - Math.abs(Math.sin((x + y * 0.6) * 0.025 + w1[i] * 7 + w2[i] * 2.5)), 8);
        const k = 228 + (G.noise((x / 256) | 0, ((y / 256) | 0) + 3) - 0.5) * 8 + (fine[i] - 0.5) * 6 - vein * 16 + (w1[i] - 0.5) * 10;
        if (d < 2) set(v, 172, 164, 152, 0, 0.8);
        else set(v, k, k - 3, k - 11, smooth(2, 6, d), 0.1 + fine[i] * 0.07);
      });
    },
    /* ألواح خشب 20 سم */
    wood() {
      const S = 512;
      const warp = noise(S, 5, 24, 11), grain = noise(S, 6, 192, 12), fine = noise(S, 128, 128, 13);
      return build(S, 1.8, (x, y, i, v) => {
        const row = (y / 64) | 0;
        const off = Math.floor(G.noise(row, 77) * S);
        const sx = (x + off) % S, piece = (sx / 256) | 0;
        const d = Math.min(y % 64, 64 - (y % 64), sx % 256, 256 - (sx % 256));
        const tone = (G.noise(row, piece + 5) - 0.5) * 34;
        const rings = 0.5 + 0.5 * Math.sin(y * 0.55 + warp[i] * 22 + row * 3);
        const k = tone + (grain[i] - 0.5) * 38 - rings * 16 + (fine[i] - 0.5) * 8;
        if (d < 1.3) set(v, 74, 48, 28, 0, 0.7);
        else set(v, 184 + k, 136 + k * 0.82, 90 + k * 0.62, smooth(1.2, 3.5, d) + grain[i] * 0.25, 0.34 + rings * 0.12 + fine[i] * 0.06);
      });
    },
    /* محارة: بتتلون من لون العمارة */
    plaster() {
      const S = 512;
      const big = noise(S, 4, 4, 51), mid = noise(S, 13, 13, 52), fine = noise(S, 150, 150, 53), streak = noise(S, 12, 2, 54), grit = noise(S, 256, 256, 55);
      return build(S, 2.4, (x, y, i, v) => {
        const stain = smooth(0.52, 0.85, big[i] * 0.65 + mid[i] * 0.35);
        const k = 244 - stain * 26 - smooth(0.62, 0.95, streak[i]) * 4 + (fine[i] - 0.5) * 8 + (grit[i] - 0.5) * 7;
        set(v, k, k - 2, k - 6 - stain * 6, fine[i] * 0.8 + grit[i] * 0.45 + mid[i] * 0.6, 0.93);
      });
    },
    /* طوب أحمر بمونة */
    brick() {
      const S = 512;
      const RH = S / 24, BW = S / 6;
      const grain = noise(S, 160, 160, 61), big = noise(S, 9, 9, 62);
      return build(S, 3.2, (x, y, i, v) => {
        const row = (y / RH) | 0, sx = (x + (row % 2) * (BW / 2)) % S, col = (sx / BW) | 0;
        const d = edge(sx % BW, y % RH, BW, RH);
        const burnt = G.noise(col, row + 90) < 0.12 ? -30 : 0;
        const k = (G.noise(col, row + 14) - 0.5) * 44 + (grain[i] - 0.5) * 30 + (big[i] - 0.5) * 22 + burnt;
        if (d < 1.9) { const m = 190 + (grain[i] - 0.5) * 30; set(v, m, m - 10, m - 28, 0, 0.95); }
        else set(v, 170 + k, 86 + k * 0.7, 60 + k * 0.5, smooth(1.8, 4, d) * 1.3 + grain[i] * 0.5, 0.88);
      });
    },
    /* شتر صاج */
    shutter() {
      const S = 256;
      const streak = noise(S, 48, 3, 71), grime = noise(S, 9, 9, 72), fine = noise(S, 128, 128, 73);
      return build(S, 3.4, (x, y, i, v) => {
        const t = (y % 16) / 16;
        const h = Math.sin(Math.min(1, t * 1.25) * Math.PI) * 1.7;
        const dirt = smooth(0.55, 0.9, grime[i]) * 24 + smooth(0.62, 0.95, streak[i]) * 18;
        const k = 184 + (fine[i] - 0.5) * 8 - dirt - (t > 0.84 ? 44 : 0);
        set(v, k - 4, k, k + 5, h, 0.34 + dirt / 80 + fine[i] * 0.05);
      });
    },
    grass() {
      const S = 512;
      const blades = painted(S, (c, wrap) => {
        c.fillStyle = '#4d7a33';
        c.fillRect(0, 0, S, S);
        const r = rnd(16);
        const cols = ['#3c6428', '#5c8f3a', '#74a447', '#8bb355', '#456f2d', '#9aa84f'];
        for (let i = 0; i < 5200; i++) {
          const x = r() * S, y = r() * S, a = r() * 6.3, len = 4 + r() * 9, col = cols[Math.floor(r() * cols.length)];
          const draw = () => { c.strokeStyle = col; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); c.stroke(); };
          if (x < 16 || x > S - 16 || y < 16 || y > S - 16) wrap(draw);
          else draw();
        }
      });
      const big = noise(S, 6, 6, 17), fine = noise(S, 128, 128, 18);
      return build(S, 2.6, (x, y, i, v) => {
        const k = (big[i] - 0.5) * 36;
        set(v, blades[i * 4] + k, blades[i * 4 + 1] + k, blades[i * 4 + 2] + k * 0.5, blades[i * 4 + 1] / 90 + fine[i], 0.95);
      });
    },
    /* دهان حيطة من جوه */
    paint() {
      const S = 256;
      const big = noise(S, 5, 5, 81), roll = noise(S, 90, 90, 82), fine = noise(S, 200, 200, 83);
      return build(S, 1.1, (x, y, i, v) => {
        const k = 247 + (big[i] - 0.5) * 9 + (fine[i] - 0.5) * 3;
        set(v, k, k, k - 1, roll[i] * 0.7 + fine[i] * 0.3, 0.62 + big[i] * 0.12);
      });
    },
    /* سقف ألواح 60 سم */
    ceiling() {
      const S = 256;
      const fine = noise(S, 128, 128, 91);
      return build(S, 2, (x, y, i, v) => {
        const d = edge(x % 128, y % 128, 128, 128);
        const hole = G.noise(i, 5) > 0.965 ? 1 : 0;
        const k = d < 2.2 ? 214 : 236 - hole * 40 + (fine[i] - 0.5) * 8;
        set(v, k, k, k - 4, d < 2.2 ? 1.2 : fine[i] * 0.4 - hole, d < 2.2 ? 0.4 : 0.9);
      });
    }
  };

  G.makeTiles = () => {
    const out = {};
    const opts = { terrazzo: [0.45], asphalt: [0.9], pavers: [1], tiles: [0.5], wood: [0.6], plaster: [0.8], brick: [1], shutter: [1, 1], grass: [0.9], paint: [0.4], ceiling: [0.7] };
    for (const [name, make] of Object.entries(MAKERS)) {
      const t = make();
      out[name] = { color: t.color, surf: t.surf, strength: opts[name][0], metal: opts[name][1] || 0 };
    }
    return out;
  };

  /* ضوضاء الوسخ: 4 قنوات مستقلة، كل واحدة طبقات من الخشن للناعم، وبتتكرر من غير فاصل */
  G.makeNoiseTex = (size) => {
    size = size || 256;
    const data = new Uint8Array(size * size * 4);
    for (let ch = 0; ch < 4; ch++) {
      const acc = new Float32Array(size * size);
      let total = 0;
      for (let o = 0; o < 5; o++) {
        const cells = 6 << o, amp = Math.pow(0.56, o);
        const n = noise(size, cells, cells, 700 + ch * 37 + o * 5);
        for (let i = 0; i < acc.length; i++) acc[i] += n[i] * amp;
        total += amp;
      }
      for (let i = 0; i < acc.length; i++) data[i * 4 + ch] = Math.round(clamp01((acc[i] / total - 0.5) * 2.1 + 0.5) * 255);
    }
    return { data, size };
  };

  /* ضوضاء تلاتية الأبعاد بتتكرر: للقماش والشعر والجلد. بتتقرا من إحداثيات جسم الشخص نفسه، فمبتتزحلقش لما يتحرك */
  G.makeNoise3 = (size) => {
    const n = size || 32, vox = n * n * n, data = new Uint8Array(vox * 4);
    const sm = (t) => t * t * (3 - 2 * t);
    for (let ch = 0; ch < 4; ch++) {
      const acc = new Float32Array(vox);
      let total = 0;
      for (let o = 0; o < 4; o++) {
        const cells = 2 << o, amp = Math.pow(0.55, o);
        const lat = new Float32Array(cells * cells * cells);
        let h = (900 + ch * 131 + o * 17) >>> 0;
        for (let i = 0; i < lat.length; i++) {
          h = (Math.imul(h ^ (h >>> 15), 2246822519) + 374761393) >>> 0;
          h = (h ^ (h >>> 13)) >>> 0;
          lat[i] = (h % 65536) / 65535;
        }
        const at = (x, y, z) => lat[((z % cells) * cells + (y % cells)) * cells + (x % cells)];
        for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const fx = (x / n) * cells, fy = (y / n) * cells, fz = (z / n) * cells;
          const ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz);
          const tx = sm(fx - ix), ty = sm(fy - iy), tz = sm(fz - iz);
          const x0 = at(ix, iy, iz) + (at(ix + 1, iy, iz) - at(ix, iy, iz)) * tx;
          const x1 = at(ix, iy + 1, iz) + (at(ix + 1, iy + 1, iz) - at(ix, iy + 1, iz)) * tx;
          const x2 = at(ix, iy, iz + 1) + (at(ix + 1, iy, iz + 1) - at(ix, iy, iz + 1)) * tx;
          const x3 = at(ix, iy + 1, iz + 1) + (at(ix + 1, iy + 1, iz + 1) - at(ix, iy + 1, iz + 1)) * tx;
          const y0 = x0 + (x1 - x0) * ty, y1 = x2 + (x3 - x2) * ty;
          acc[(z * n + y) * n + x] += (y0 + (y1 - y0) * tz) * amp;
        }
        total += amp;
      }
      for (let i = 0; i < vox; i++) data[i * 4 + ch] = Math.round(clamp01((acc[i] / total - 0.5) * 2.4 + 0.5) * 255);
    }
    return { data, size: n };
  };

  /* ---------- أطلس التفاصيل ---------- */
  const SIZE = 1024;
  const SIGN_FONT = '"Lalezar", "Cairo", "Noto Kufi Arabic", "DejaVu Sans", sans-serif';
  const TEXT_FONT = '"Cairo", "Noto Sans Arabic", "DejaVu Sans", sans-serif';

  /* وش: خلفية شفافة والعينين والحواجب والمناخير والبق. النسب متظبطة على رقعة الوش */
  function face(c, w, h, o) {
    const k = w / 128;
    c.save();
    c.scale(k, k);
    const E = (x, y, rx, ry, color) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
    const soft = (x, y, r, color) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); E(x, y, r, r, g); };
    const line = (pts, width, color) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); c.moveTo(pts[0], pts[1]); c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); c.stroke(); };
    const fem = o.female, kid = o.kid, old = o.old;
    for (const x of [43, 85]) {
      soft(x, 49, 14, 'rgba(70,30,15,0.22)');
      const eh = kid ? 4.6 : 3.9;
      E(x, 51, 7.6, eh, '#e9e4dc');
      E(x, 51.2, 3.5, 3.6, o.eye || '#3a2314');
      E(x, 51.2, 1.7, 1.8, '#0b0706');
      E(x + 1.3, 49.8, 0.9, 0.9, 'rgba(255,255,255,0.9)');
      line([x - 8.4, 50.8, x, 51 - eh * 1.75, x + 8.4, 50.8], fem ? 2.5 : 1.8, '#2a160e');
      line([x - 7, 53.4, x, 51 + eh * 1.3, x + 7, 53.4], 0.8, 'rgba(90,45,30,0.55)');
      const brow = old ? 'rgba(190,185,175,0.95)' : o.brow || 'rgba(28,16,10,0.92)';
      const out = x < 64 ? -1 : 1;
      line([x - out * 8, 40.5, x + out * 1, fem ? 35.5 : 37, x + out * 11, 41], fem ? 2.2 : kid ? 2.4 : 3.8, brow);
    }
    /* المناخير */
    line([59, 52, 57.5, 62, 56.5, 68], 1.6, 'rgba(110,50,30,0.28)');
    line([69, 52, 70.5, 62, 71.5, 68], 1.2, 'rgba(110,50,30,0.16)');
    soft(64, 73.5, 10, 'rgba(90,35,20,0.28)');
    E(59.6, 71.4, 2.1, 1.3, 'rgba(60,22,12,0.62)');
    E(68.4, 71.4, 2.1, 1.3, 'rgba(60,22,12,0.62)');
    /* البق */
    const lip = fem ? 'rgba(165,50,60,0.92)' : 'rgba(135,62,52,0.8)';
    const smile = o.smile || 0;
    c.fillStyle = lip;
    c.beginPath();
    c.moveTo(51, 84 - smile);
    c.quadraticCurveTo(58, 79.5, 64, 81.8);
    c.quadraticCurveTo(70, 79.5, 77, 84 - smile);
    c.quadraticCurveTo(64, 86 + smile, 51, 84 - smile);
    c.fill();
    c.fillStyle = fem ? 'rgba(190,70,78,0.85)' : 'rgba(150,75,62,0.62)';
    c.beginPath();
    c.moveTo(52.5, 84.8 - smile);
    c.quadraticCurveTo(64, 86.5 + smile, 75.5, 84.8 - smile);
    c.quadraticCurveTo(64, fem ? 95 : 92.5, 52.5, 84.8 - smile);
    c.fill();
    line([50.5, 84.2 - smile, 64, 85.4 + smile * 1.5, 77.5, 84.2 - smile], 1.3, 'rgba(60,18,14,0.9)');
    soft(64, 97, 9, 'rgba(90,35,20,0.16)');
    if (fem || kid) for (const x of [34, 94]) soft(x, 70, 14, 'rgba(210,70,60,0.2)');
    if (o.stubble) {
      const r = rnd(o.stubble);
      for (let i = 0; i < 900; i++) {
        const x = 20 + r() * 88, y = 68 + r() * 52;
        if (y < 78 && x > 48 && x < 80) continue;
        if (y > 79 && y < 93 && x > 50 && x < 78) continue;
        c.fillStyle = 'rgba(25,15,10,' + (0.16 + r() * 0.2) + ')';
        c.fillRect(x, y, 1.1, 1.1);
      }
    }
    if (o.mustache) {
      c.fillStyle = old ? 'rgba(205,200,190,0.96)' : 'rgba(24,14,9,0.94)';
      c.beginPath();
      c.moveTo(47, 83.5);
      c.quadraticCurveTo(52, 74.5, 64, 76.5);
      c.quadraticCurveTo(76, 74.5, 81, 83.5);
      c.quadraticCurveTo(72, 79.5, 64, 81.5);
      c.quadraticCurveTo(56, 79.5, 47, 83.5);
      c.fill();
    }
    if (old) {
      for (const y of [22, 28]) line([42, y + 1, 64, y - 2, 86, y + 1], 0.9, 'rgba(100,50,30,0.35)');
      line([52, 66, 45, 76, 45, 90], 1.2, 'rgba(100,50,30,0.38)');
      line([76, 66, 83, 76, 83, 90], 1.2, 'rgba(100,50,30,0.38)');
      for (const x of [29, 99]) { line([x, 48, x + (x < 64 ? -5 : 5), 46, x + (x < 64 ? -8 : 8), 43], 0.8, 'rgba(100,50,30,0.35)'); line([x, 54, x + (x < 64 ? -5 : 5), 56, x + (x < 64 ? -8 : 8), 59], 0.8, 'rgba(100,50,30,0.35)'); }
    }
    c.restore();
  }

  const FACES = {
    m1: { smile: 0.6 }, m2: { smile: 1.8, eye: '#4a3018' }, m3: { stubble: 3 }, mustache: { mustache: true, stubble: 9 }, beard: { mustache: true },
    f1: { female: true, smile: 1.4 }, f2: { female: true, smile: 0.3, eye: '#4d3420' }, kid: { kid: true, smile: 2.2, brow: 'rgba(40,22,12,0.75)' },
    oldm: { old: true, mustache: true }, oldf: { old: true, female: true, smile: 1 }
  };

  function keyboard(c, w, h, rgb) {
    c.fillStyle = '#121317';
    c.fillRect(0, 0, w, h);
    if (rgb) {
      const g = c.createLinearGradient(0, 0, w, 0);
      ['#ff2d55', '#ff9f0a', '#30d158', '#0af', '#bf5af2', '#ff2d55'].forEach((col, i) => g.addColorStop(i / 5, col));
      c.fillStyle = g;
      c.fillRect(3, 3, w - 6, h - 6);
    }
    const rows = [14, 13, 13, 12, 9];
    const unit = (w * 0.74 - 8) / 14.5;
    const kh = (h - 10) / 5;
    const key = (x, y, kw, big) => {
      c.fillStyle = '#0a0b0d';
      c.fillRect(x, y, kw - 2, kh - 2);
      c.fillStyle = '#2b2e35';
      c.fillRect(x + 1, y + 0.6, kw - 4, kh - 4.4);
      if (!big) { c.fillStyle = rgb ? 'rgba(255,255,255,0.75)' : 'rgba(215,218,225,0.7)'; c.fillRect(x + kw * 0.28, y + kh * 0.26, kw * 0.22, 2); }
    };
    rows.forEach((n, r) => {
      let x = 5;
      for (let i = 0; i < n; i++) {
        let kw = unit;
        if (r === 4 && i === 3) kw = unit * 6.5;
        else if (i === n - 1) kw = w * 0.74 - 3 - x;
        else if (i === 0 && r > 0) kw = unit * (1 + r * 0.22);
        key(x, 5 + r * kh, Math.max(6, kw), r === 4 && i === 3);
        x += kw;
      }
      for (let i = 0; i < 4; i++) key(w * 0.77 + i * ((w * 0.23 - 5) / 4), 5 + r * kh, (w * 0.23 - 5) / 4, false);
    });
  }

  function mousepad(c, w, h, a, b) {
    c.fillStyle = '#101218';
    c.fillRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    c.strokeStyle = g;
    for (let i = 0; i < 7; i++) {
      c.lineWidth = 6 - i * 0.7;
      c.beginPath();
      c.moveTo(-10, h * 0.2 + i * 13);
      c.bezierCurveTo(w * 0.3, h * (0.9 - i * 0.1), w * 0.6, h * (0.1 + i * 0.07), w + 10, h * 0.55 + i * 9);
      c.stroke();
    }
    c.strokeStyle = '#2b2f3a';
    c.lineWidth = 5;
    c.strokeRect(2.5, 2.5, w - 5, h - 5);
  }

  function leaves(c, w, h) {
    const r = rnd(61);
    const cols = ['#2f6a2a', '#3f7f30', '#559a3a', '#6cae45', '#2c5c27', '#81b84f'];
    for (let i = 0; i < 620; i++) {
      const a = r() * 6.3, rr = Math.sqrt(r()) * 0.46;
      const x = w / 2 + Math.cos(a) * rr * w, y = h / 2 + Math.sin(a) * rr * h * 0.92;
      c.save();
      c.translate(x, y);
      c.rotate(r() * 6.3);
      c.fillStyle = cols[Math.floor(r() * cols.length)];
      c.beginPath();
      c.ellipse(0, 0, 11 + r() * 8, 4.5 + r() * 3, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(20,50,15,0.5)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(-9, 0);
      c.lineTo(9, 0);
      c.stroke();
      c.restore();
    }
  }

  function neonText(c, w, h, str, size) {
    c.direction = 'rtl';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let s = size;
    for (let i = 0; i < 12; i++) { c.font = '400 ' + Math.round(s) + 'px ' + SIGN_FONT; if (c.measureText(str).width < w - 30) break; s *= 0.9; }
    c.lineJoin = 'round';
    c.strokeStyle = '#ffffff';
    c.lineWidth = 5;
    c.strokeText(str, w / 2, h / 2);
  }
  function neonPad(c, w, h) {
    c.strokeStyle = '#ffffff';
    c.lineWidth = 6;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(w * 0.28, h * 0.2);
    c.lineTo(w * 0.72, h * 0.2);
    c.bezierCurveTo(w * 0.9, h * 0.22, w * 0.99, h * 0.82, w * 0.84, h * 0.84);
    c.bezierCurveTo(w * 0.75, h * 0.85, w * 0.7, h * 0.62, w * 0.6, h * 0.62);
    c.lineTo(w * 0.4, h * 0.62);
    c.bezierCurveTo(w * 0.3, h * 0.62, w * 0.25, h * 0.85, w * 0.16, h * 0.84);
    c.bezierCurveTo(w * 0.01, h * 0.82, w * 0.1, h * 0.22, w * 0.28, h * 0.2);
    c.stroke();
    c.beginPath();
    c.moveTo(w * 0.26, h * 0.41); c.lineTo(w * 0.4, h * 0.41); c.moveTo(w * 0.33, h * 0.31); c.lineTo(w * 0.33, h * 0.51);
    c.stroke();
    for (const [x, y] of [[0.67, 0.33], [0.74, 0.42], [0.6, 0.42], [0.67, 0.51]]) { c.beginPath(); c.arc(w * x, h * y, 4, 0, Math.PI * 2); c.stroke(); }
  }

  /* شباك منور من جوه: ستاير وظلال */
  function windowLit(c, w, h, seed) {
    const r = rnd(seed);
    const warm = [['#ffe2a8', '#e9a552'], ['#fff0cf', '#d9b877'], ['#dff0ff', '#8fb5d6']][seed % 3];
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, warm[0]);
    g.addColorStop(1, warm[1]);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const curtain = ['#a8452f', '#d8cbb0', '#4d6f8f'][Math.floor(r() * 3)];
    for (const side of [0, 1]) {
      const cw = w * (0.18 + r() * 0.22);
      for (let i = 0; i < 6; i++) {
        c.fillStyle = curtain;
        c.globalAlpha = 0.55 + (i % 2) * 0.3;
        const x = side ? w - cw + (i * cw) / 6 : (i * cw) / 6;
        c.fillRect(x, 0, cw / 6 + 1, h);
      }
    }
    c.globalAlpha = 0.5;
    c.fillStyle = '#3a2416';
    c.fillRect(0, h * 0.8, w, h * 0.2);
    c.beginPath();
    c.arc(w * (0.35 + r() * 0.3), h * 0.74, w * 0.1, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
  }
  function windowDark(c, w, h) {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#3c566c');
    g.addColorStop(0.45, '#233444');
    g.addColorStop(0.55, '#3a5165');
    g.addColorStop(1, '#16222e');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }

  G.makeDetail = () => {
    const cv = canvas(SIZE, SIZE);
    const ctx = cv.getContext('2d');
    const entries = new Map();
    const A = { canvas: cv, version: 1 };
    const add = (key, x, y, w, h, draw) => { const e = { x, y, w, h, draw }; entries.set(key, e); paint(e); };
    function paint(e) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, e.x, e.y);
      ctx.beginPath();
      ctx.rect(0, 0, e.w, e.h);
      ctx.clip();
      ctx.clearRect(0, 0, e.w, e.h);
      e.draw(ctx, e.w, e.h);
      ctx.restore();
    }
    Object.entries(FACES).forEach(([key, o], i) => add('face_' + key, (i % 8) * 128, Math.floor(i / 8) * 128, 126, 126, (c, w, h) => face(c, w, h, o)));
    add('keyboard', 0, 256, 256, 96, (c, w, h) => keyboard(c, w, h, false));
    add('keyboard_rgb', 260, 256, 256, 96, (c, w, h) => keyboard(c, w, h, true));
    add('pad_red', 520, 256, 128, 96, (c, w, h) => mousepad(c, w, h, '#ff2a4d', '#ff9a3c'));
    add('pad_blue', 652, 256, 128, 96, (c, w, h) => mousepad(c, w, h, '#24d6ff', '#8a4dff'));
    add('mesh', 784, 256, 64, 96, (c, w, h) => {
      c.fillStyle = '#101115';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#2d3038';
      for (let y = 3, j = 0; y < h - 2; y += 5, j++) for (let x = 3 + (j % 2) * 3; x < w - 2; x += 6) { c.beginPath(); c.arc(x, y, 1.7, 0, Math.PI * 2); c.fill(); }
    });
    add('clock', 856, 256, 96, 96, (c, w, h) => {
      c.fillStyle = '#f6f4ee';
      c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#23262c'; c.lineWidth = 5; c.stroke();
      c.lineWidth = 3;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.beginPath(); c.moveTo(w / 2 + Math.sin(a) * 34, h / 2 - Math.cos(a) * 34); c.lineTo(w / 2 + Math.sin(a) * 40, h / 2 - Math.cos(a) * 40); c.stroke(); }
      c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 - 20, h / 2 - 10); c.stroke();
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + 6, h / 2 - 32); c.stroke();
    });
    add('leaves', 0, 360, 256, 256, leaves);
    add('neon_play', 260, 360, 512, 140, (c, w, h) => neonText(c, w, h, 'يلا نلعب', 108));
    add('neon_pad', 776, 360, 240, 150, neonPad);
    add('neon_open', 260, 508, 384, 108, (c, w, h) => neonText(c, w, h, 'ألعاب أونلاين', 76));
    for (let i = 0; i < 3; i++) add('win_lit' + i, i * 100, 624, 96, 128, (c, w, h) => windowLit(c, w, h, i + 3));
    add('win_dark', 300, 624, 96, 128, windowDark);
    add('white', 400, 624, 32, 32, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); });
    /* [u0, v0, u1, v1] للمجسمات الثابتة، و[x, y, عرض، ارتفاع] للمتحركة */
    A.uv = (key) => {
      const e = entries.get(key);
      if (!e) throw new Error('تفصيلة مش موجودة: ' + key);
      return [(e.x + 0.5) / SIZE, (e.y + 0.5) / SIZE, (e.x + e.w - 0.5) / SIZE, (e.y + e.h - 0.5) / SIZE];
    };
    const rects = new Map();
    A.rect = (key) => {
      let r = rects.get(key);
      if (!r) { const u = A.uv(key); r = [u[0], u[1], u[2] - u[0], u[3] - u[1]]; rects.set(key, r); }
      return r;
    };
    A.redrawAll = () => { for (const e of entries.values()) paint(e); A.version++; };
    return A;
  };
  G.TEXT_FONT = TEXT_FONT;
})(typeof globalThis !== 'undefined' ? globalThis : window);
