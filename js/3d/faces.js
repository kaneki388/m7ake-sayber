/* وشوش الصور: بنفك الصور المقننة (assets/faces.js، ملف اختياري) ونركّبها في أطلس واحد بعد قناع بيضاوي ناعم.
   الأطلس 4 أعمدة × 4 صفوف، وكل خانة 256×340 والعينين والبق في نفس المكان في كل الخانات.
   لو الملف مش موجود اللعبة بتكمّل بالوشوش المرسومة عادي. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const SW = 256, SH = 340, COLS = 4, ROWS = 4, MAX = COLS * ROWS;
  const AW = SW * COLS, AH = SH * ROWS;

  const Faces = { list: [], ready: false, version: 0, canvas: null, skins: new Float32Array(MAX * 3).fill(0.8) };

  /* قناع بيضاوي: مركزه تحت العينين بشوية، والحافة بتدوب في لون الجلد */
  function mask(chin) {
    const out = new Uint8ClampedArray(SW * SH);
    const yc = 189, top = yc - 30, bot = Math.max(70, chin - 8 - yc);
    for (let y = 0; y < SH; y++) {
      const dy = y - yc, sy = dy < 0 ? top : bot;
      for (let x = 0; x < SW; x++) {
        const r = Math.hypot((x - 128) / 97, dy / sy);
        let t = Math.max(0, Math.min(1, (1 - r) / 0.2));
        t = t * t * (3 - 2 * t);
        out[y * SW + x] = t * 255;
      }
    }
    return out;
  }

  let ctx = null, tmp = null;
  function place(entry, img) {
    const x0 = (entry.slot % COLS) * SW, y0 = Math.floor(entry.slot / COLS) * SH;
    tmp.clearRect(0, 0, SW, SH);
    tmp.drawImage(img, 0, 0, SW, SH);
    const id = tmp.getImageData(0, 0, SW, SH);
    const m = mask(entry.chin);
    for (let i = 0, n = SW * SH; i < n; i++) id.data[i * 4 + 3] = m[i];
    ctx.clearRect(x0, y0, SW, SH);
    ctx.putImageData(id, x0, y0);
  }

  function addEntry(d, img) {
    if (Faces.list.length >= MAX) return null;
    const slot = Faces.list.length;
    const c = G.rgb(d.skin);
    const e = {
      id: d.id, g: d.g, style: d.style, hair: d.hair, hijab: !!d.hijab, beard: !!d.beard, glasses: !!d.glasses, bangs: !!d.bangs,
      chin: d.chin || 310, skin: c, slot, user: !!d.user,
      rect: [(slot % COLS) * SW / AW, Math.floor(slot / COLS) * SH / AH, SW / AW, SH / AH]
    };
    Faces.skins.set(c, slot * 3);
    Faces.list.push(e);
    place(e, img);
    return e;
  }

  /* بيفك كل الصور ويبني الأطلس. done(true) لما يخلّص */
  Faces.init = (done) => {
    const data = root.CS.FACE_DATA || [];
    const doc = root.document;
    if (!data.length || !doc || Faces.ready) { if (done) done(Faces.ready); return; }
    const canvas = doc.createElement('canvas');
    canvas.width = AW; canvas.height = AH;
    ctx = canvas.getContext('2d', { willReadFrequently: true });
    const t = doc.createElement('canvas');
    t.width = SW; t.height = SH;
    tmp = t.getContext('2d', { willReadFrequently: true });
    Faces.canvas = canvas;
    const imgs = new Array(data.length);
    let left = data.length;
    const finish = () => {
      data.forEach((d, i) => { if (imgs[i]) addEntry(d, imgs[i]); });
      Faces.ready = Faces.list.length > 0;
      Faces.version++;
      if (done) done(Faces.ready);
    };
    data.forEach((d, i) => {
      const img = new root.Image();
      img.onload = () => { imgs[i] = img; if (!--left) finish(); };
      img.onerror = () => { if (!--left) finish(); };
      img.src = d.jpg;
    });
  };

  /* اختيار وش لشخص: seed ثابت، o = {female, hijab, clean} */
  Faces.pick = (seed, o) => {
    const pool = Faces.list.filter((e) => e.g === (o.female ? 'f' : 'm') && (!o.hijab || e.hijab) && (!o.clean || !e.beard));
    if (!pool.length) return null;
    return { face: pool[Math.floor(G.noise(seed, 91) * pool.length) % pool.length], flip: G.noise(seed, 92) < 0.5 };
  };

  /* مستطيل الخانة في الأطلس (والعرض سالب لو الصورة مقلوبة يمين/شمال) */
  Faces.rect = (e, flip) => (flip ? [e.rect[0] + e.rect[2], e.rect[1], -e.rect[2], e.rect[3]] : e.rect);

  CS.Faces = Faces;
})(typeof globalThis !== 'undefined' ? globalThis : window);
