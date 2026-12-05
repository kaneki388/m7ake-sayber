/* رسّام WebGL2: مجسمات ثابتة، ونسخ متحركة (instancing)، وضل الشمس وضل اللمض، والسما، ومؤثرات التصوير. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const M = G.M;
  const INST = 32;
  const NEAR = 0.07, FAR = 220;

  /* مستويات الجودة: الدقة، تنعيم الحواف، مقاس خرايط الضل، عينات ظلال الأركان، التوهج، عدد اللمض */
  const QUALITY = {
    high: { name: 'high', scale: 1.5, samples: 4, sun: 2048, room: 1024, ao: 14, bloom: 5, lights: 28, fxaa: false, detail: 1 },
    medium: { name: 'medium', scale: 1.2, samples: 0, sun: 1536, room: 768, ao: 9, bloom: 4, lights: 18, fxaa: true, detail: 0.6 },
    low: { name: 'low', scale: 0.9, samples: 0, sun: 1024, room: 0, ao: 0, bloom: 3, lights: 10, fxaa: true, detail: 0.2 }
  };
  G.QUALITY = QUALITY;
  /* وسخ وتراب وبروز دقيق لكل خامة: [وسخ، تراب، بروز]. الناس والملصقات صفر */
  const NONE = [0, 0, 0];
  const REAL = {
    asphalt: [1, 0.6, 1], pavers: [1, 0.7, 1], terrazzo: [0.55, 0.5, 0.8], tiles: [0.5, 0.5, 0.8], wood: [0.6, 0.8, 0.7], plaster: [1, 0.5, 0.8],
    brick: [0.9, 0.5, 1], shutter: [1, 0.6, 1], grass: [0.3, 0, 0.3], paint: [0.9, 0.5, 0.7], ceiling: [0.7, 0.3, 0.5], plain: [0.7, 0.8, 0.8],
    prop: [0.75, 0.9, 0.8], atlas: NONE, detail: NONE, glass: NONE, faces: NONE, devart: NONE
  };
  const PROPS = new Set(['cube', 'rbox', 'capsule', 'cyl', 'cone', 'ball', 'torus', 'tire', 'frustum']);

  /* [الاسم، الشكل، الخامة، أقصى عدد] */
  const BATCHES = [
    ['cube', 'cube', 'plain', 6000], ['rbox', 'rbox', 'plain', 3000], ['capsule', 'capsule', 'plain', 1500], ['cyl', 'cyl', 'plain', 1800],
    ['cone', 'cone', 'plain', 300], ['ball', 'ball', 'plain', 1500], ['torus', 'torus', 'plain', 200], ['tire', 'tire', 'plain', 160], ['frustum', 'frustum', 'plain', 60],
    /* أجزاء الناس */
    ['torso', 'torso', 'plain', 160], ['torsof', 'torsof', 'plain', 100], ['hips', 'hips', 'plain', 100], ['band', 'band', 'plain', 300], ['skirt', 'skirt', 'plain', 80],
    ['sleeve', 'sleeve', 'plain', 200], ['uparm', 'uparm', 'plain', 200], ['forearm', 'forearm', 'plain', 200], ['thigh', 'thigh', 'plain', 200], ['shin', 'shin', 'plain', 200], ['hand', 'hand', 'plain', 200], ['shoe', 'shoe', 'plain', 200], ['nose', 'nose', 'plain', 100],
    ['head', 'head', 'plain', 100], ['face', 'face', 'detail', 100], ['pface', 'pface', 'faces', 80], ['pfaceLo', 'pfaceLo', 'faces', 120], ['hair', 'hair', 'plain', 80], ['hairside', 'hairside', 'plain', 60], ['curly', 'curly', 'plain', 60], ['buzz', 'buzz', 'plain', 60], ['sidehair', 'sidehair', 'plain', 40],
    ['longhair', 'longhair', 'plain', 50], ['ponytail', 'ponytail', 'plain', 40], ['hijab', 'hijab', 'plain', 60], ['beard', 'beard', 'plain', 60], ['cap', 'cap', 'plain', 40], ['skullcap', 'skullcap', 'plain', 30],
    ['quad', 'quad', 'atlas', 500], ['dquad', 'quad', 'detail', 800], ['flat', 'flat', 'detail', 200], ['devquad', 'quad', 'devart', 400]
  ];
  const HELD = ['cube', 'rbox', 'capsule', 'cyl', 'ball', 'torus', 'dquad', 'forearm', 'hand'];

  G.createRenderer = (canvas) => {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const hdr = !!gl.getExtension('EXT_color_buffer_float');
    const S = G.Shaders;

    const shader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(s));
      return s;
    };
    const program = (vs, fs) => {
      const p = gl.createProgram();
      gl.attachShader(p, shader(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('program: ' + gl.getProgramInfoLog(p));
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
      for (let i = 0; i < n; i++) {
        const info = gl.getActiveUniform(p, i);
        u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name);
      }
      return { p, u };
    };
    const main = program(S.MAIN_VS, S.MAIN_FS);
    const depthProg = program(S.DEPTH_VS, S.DEPTH_FS);
    const sky = program(S.FULL_VS, S.SKY_FS);
    const post = hdr ? G.createPost(gl, program) : null;
    const emptyVao = gl.createVertexArray();

    /* ---------- الخامات ---------- */
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    function texture(source, repeat, existing) {
      const t = existing || gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      return t;
    }
    const white = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, white);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const materials = { plain: { map: white }, glass: { map: white } };
    let atlasVersion = -1;
    const dummy = G.depthMap(gl, 1);
    let sunMap = null, roomMap = null, noiseTex = null, noise3Tex = null;
    const faceSkin = new Float32Array(16 * 3).fill(0.8);

    /* ---------- المجسمات ---------- */
    function vertexLayout() {
      const stride = G.STRIDE * 4;
      for (const [loc, size, off] of [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 2, 9], [4, 4, 11]]) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off * 4);
      }
    }
    function staticMesh(parts) {
      return parts.filter((p) => p.count).map((p) => {
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, p.data, gl.STATIC_DRAW);
        vertexLayout();
        gl.bindVertexArray(null);
        return { vao, buf, count: p.count, tex: p.tex };
      });
    }
    const shapes = G.makeShapes();
    const shapeBuffers = new Map();
    function shapeBuffer(name) {
      let b = shapeBuffers.get(name);
      if (!b) {
        b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, shapes[name].data, gl.STATIC_DRAW);
        shapeBuffers.set(name, b);
      }
      return b;
    }
    /* مجموعة نسخ لشكل واحد */
    function batch(shape, tex, capacity) {
      const buf = shapeBuffer(shape);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      vertexLayout();
      const ibuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, ibuf);
      const data = new Float32Array(capacity * INST);
      gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
      for (let i = 0; i < 8; i++) {
        const loc = 5 + i;
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, INST * 4, i * 16);
        gl.vertexAttribDivisor(loc, 1);
      }
      gl.bindVertexArray(null);
      return { vao, ibuf, data, capacity, count: 0, verts: shapes[shape].count, tex, shape };
    }
    const batches = {};
    for (const [name, shape, tex, cap] of BATCHES) {
      batches[name] = batch(shape, tex, cap);
      batches[name].real = PROPS.has(name) ? REAL.prop : NONE;
    }
    const held = {};
    for (const name of HELD) { held[name] = batch(batches[name].shape, batches[name].tex, 40); held[name].real = NONE; }
    const blobs = batch('flat', 'plain', 300);

    const white3 = [1, 1, 1];
    const noRect = [0, 0, 1, 1];
    function add(b, m, color, o, rect) {
      if (!b || b.count >= b.capacity) return;
      const d = b.data, i = b.count * INST;
      d.set(m, i);
      const c = color ? G.rgb(color) : white3;
      d[i + 16] = c[0]; d[i + 17] = c[1]; d[i + 18] = c[2]; d[i + 19] = o && o.alpha != null ? o.alpha : 1;
      d[i + 20] = o && o.indoor ? 1 : 0; d[i + 21] = (o && o.emis) || 0; d[i + 22] = (o && o.pick) || 0;
      d[i + 23] = o ? G.matCode(o.rough, o.metal) + (o.skin ? 4 : 0) + (o.cloth ? 8 : 0) + (o.hair ? 16 : 0) : -1;
      const r = rect || noRect;
      d[i + 24] = r[0]; d[i + 25] = r[1]; d[i + 26] = r[2]; d[i + 27] = r[3];
      const shape = b.shape;
      d[i + 28] = shape === 'capsule' ? -1 : shape === 'rbox' ? (o && o.round) || 0.018 : 0;
      d[i + 29] = shape === 'pface' || shape === 'pfaceLo' ? 2 : shape === 'face' || (o && o.decal) ? 1 : 0;
      d[i + 30] = (o && o.slot) || 0; d[i + 31] = 0;
      b.count++;
    }

    const view = M.create();
    const proj = M.create();
    const viewProj = M.create();
    const sunMat = M.create();
    const roomMat = M.create();
    const lightPos = new Float32Array(S.MAX_LIGHTS * 4);
    const lightCol = new Float32Array(S.MAX_LIGHTS * 4);
    let quality = QUALITY.high;

    /* إسقاط متوازي من ناحية الضوء: محور اليمين والفوق واتجاه الضوء، ونص المقاس */
    function ortho(out, center, right, up, L, half, depth) {
      const dot = (a) => a[0] * center[0] + a[1] * center[1] + a[2] * center[2];
      out[0] = right[0] / half; out[4] = right[1] / half; out[8] = right[2] / half; out[12] = -dot(right) / half;
      out[1] = up[0] / half; out[5] = up[1] / half; out[9] = up[2] / half; out[13] = -dot(up) / half;
      out[2] = -L[0] / depth; out[6] = -L[1] / depth; out[10] = -L[2] / depth; out[14] = dot(L) / depth;
      out[3] = 0; out[7] = 0; out[11] = 0; out[15] = 1;
      return out;
    }
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const normalize = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

    function sunMatrix(env, eye, fwd, size) {
      const half = 21, L = normalize(env.sunDir);
      const right = normalize(cross(Math.abs(L[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0], L));
      const up = cross(L, right);
      const focus = [eye[0] + fwd[0] * 9, 1.5, eye[2] + fwd[2] * 9];
      /* تثبيت على حدود البكسلات عشان الضل ميترعشش وإنت ماشي */
      const texel = (2 * half) / size;
      const x = Math.round((focus[0] * right[0] + focus[1] * right[1] + focus[2] * right[2]) / texel) * texel;
      const y = Math.round((focus[0] * up[0] + focus[1] * up[1] + focus[2] * up[2]) / texel) * texel;
      const z = focus[0] * L[0] + focus[1] * L[1] + focus[2] * L[2];
      const c = [0, 1, 2].map((i) => right[i] * x + up[i] * y + L[i] * z);
      return ortho(sunMat, c, right, up, L, half, 55);
    }
    const ROOM_HALF = 11;
    function roomMatrix(eye, size) {
      const texel = (2 * ROOM_HALF) / size;
      const c = [Math.round(eye[0] / texel) * texel, 1.35, Math.round(eye[2] / texel) * texel];
      return ortho(roomMat, c, [1, 0, 0], [0, 0, -1], [0, 1, 0], ROOM_HALF, 1.6);
    }

    const R = {
      gl,
      hdr,
      viewProj,
      width: 1,
      height: 1,
      fovy: 1.1,
      stats: { draws: 0, instances: 0, lights: 0 },
      get quality() { return quality; },
      setQuality(name) {
        quality = QUALITY[name] || QUALITY.medium;
        for (const m of [sunMap, roomMap]) if (m) m.free();
        sunMap = quality.sun ? G.depthMap(gl, quality.sun) : null;
        roomMap = quality.room ? G.depthMap(gl, quality.room) : null;
      },
      setTiles(tiles) {
        for (const [name, t] of Object.entries(tiles)) materials[name] = { map: texture(t.color, true), surf: texture(t.surf, true), strength: t.strength, metal: t.metal || 0 };
      },
      setAtlas(atlas) {
        if (atlas.version === atlasVersion) return;
        materials.atlas = { map: texture(atlas.canvas, false, materials.atlas && materials.atlas.map) };
        atlasVersion = atlas.version;
      },
      setDetail(canvas) { materials.detail = { map: texture(canvas, false, materials.detail && materials.detail.map) }; },
      /* أطلس وشوش الصور: لوحة واحدة + لون جلد كل وش (عشان لون الصورة يتحول للون جلد الشخص) */
      faceVersion: -1,
      setFaces(F) {
        materials.faces = { map: texture(F.canvas, false, materials.faces && materials.faces.map) };
        faceSkin.set(F.skins);
        R.faceVersion = F.version;
      },
      /* أطلس خامات الأجهزة: خلفيات الشاشات وواجهات الكيسات وزجاجها */
      devVersion: -1,
      setDevArt(D) {
        materials.devart = { map: texture(D.canvas, false, materials.devart && materials.devart.map) };
        R.devVersion = D.version;
      },
      /* ضوضاء الوسخ: بيانات خام RGBA بتتكرر */
      setNoise(n) {
        noiseTex = noiseTex || gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, noiseTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n.size, n.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, n.data);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      },
      /* ضوضاء تلاتية الأبعاد (للقماش والشعر والجلد) */
      setNoise3(n) {
        noise3Tex = noise3Tex || gl.createTexture();
        gl.bindTexture(gl.TEXTURE_3D, noise3Tex);
        gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, n.size, n.size, n.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, n.data);
        gl.generateMipmap(gl.TEXTURE_3D);
        for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, w, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      },
      mesh: staticMesh,
      free(mesh) { for (const p of mesh || []) { gl.deleteVertexArray(p.vao); gl.deleteBuffer(p.buf); } },
      resize(cssW, cssH, ratio) {
        const w = Math.max(1, Math.round(cssW * ratio)), h = Math.max(1, Math.round(cssH * ratio));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        R.width = w;
        R.height = h;
      },
      begin() {
        for (const b of Object.values(batches)) b.count = 0;
        for (const b of Object.values(held)) b.count = 0;
        blobs.count = 0;
      },
      /* الإضافة: مصفوفة الشكل جاهزة */
      add(shape, m, color, o, rect) { add(batches[shape], m, color, o, rect); },
      held(shape, m, color, o, rect) { add(held[shape], m, color, o, rect); },
      quad(m, rect, o, color) { add(batches.quad, m, color, o, rect); },
      detail(m, rect, o, color) { add(o && o.flat ? batches.flat : batches.dquad, m, color, o, rect); },
      dev(m, rect, o, color) { add(batches.devquad, m, color, o, rect); },
      shadow(m, alpha) { if (!roomMap) add(blobs, m, '#000000', { alpha }); },

      /* f: {eye, yaw, pitch, env, lights, meshes, highlight, time, exposure, panels, wet} */
      draw(f) {
        const aspect = R.width / R.height;
        const fovy = Math.min(1.6, Math.max(1.02, 2 * Math.atan(0.56 / aspect)));
        R.fovy = fovy;
        const basis = G.basis(f.yaw, f.pitch);
        M.perspective(proj, fovy, aspect, NEAR, FAR);
        M.view(view, f.eye, basis);
        M.mul(viewProj, proj, view);
        const env = f.env;

        let instances = 0;
        for (const b of [...Object.values(batches), ...Object.values(held), blobs]) {
          if (!b.count) continue;
          gl.bindBuffer(gl.ARRAY_BUFFER, b.ibuf);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data, 0, b.count * INST);
          instances += b.count;
        }
        for (let i = 0; i < 5; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
        gl.activeTexture(gl.TEXTURE0);
        /* قيم الرؤوس الثابتة للمجسمات اللي مش نسخ */
        for (let i = 0; i < 4; i++) gl.vertexAttrib4f(5 + i, i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0, i === 3 ? 1 : 0);
        gl.vertexAttrib4f(9, 1, 1, 1, 1);
        gl.vertexAttrib4f(10, 0, 0, 0, -1);
        gl.vertexAttrib4f(11, 0, 0, 1, 1);
        gl.vertexAttrib4f(12, 0, 0, 0, 0);

        /* ---------- خرايط الضل ---------- */
        const sunOn = !!(sunMap && env.shadowSun > 0.02);
        const roomOn = !!roomMap;
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.disable(gl.BLEND);
        gl.depthMask(true);
        if (sunOn || roomOn) {
          gl.disable(gl.CULL_FACE);
          gl.useProgram(depthProg.p);
          gl.uniform1i(depthProg.u.uTex, 0);
          gl.enable(gl.POLYGON_OFFSET_FILL);
          const depthPass = (map, matrix, offset) => {
            gl.bindFramebuffer(gl.FRAMEBUFFER, map.fbo);
            gl.viewport(0, 0, map.size, map.size);
            gl.clear(gl.DEPTH_BUFFER_BIT);
            gl.polygonOffset(offset, offset * 2);
            gl.uniformMatrix4fv(depthProg.u.uViewProj, false, matrix);
            const bindTex = (name) => {
              const textured = name === 'atlas' || name === 'detail';
              gl.uniform1f(depthProg.u.uAlphaTest, textured ? 1 : 0);
              if (textured) gl.bindTexture(gl.TEXTURE_2D, materials[name] ? materials[name].map : white);
            };
            for (const mesh of f.meshes) for (const p of mesh) {
              if (p.tex === 'glass') continue;
              bindTex(p.tex);
              gl.bindVertexArray(p.vao);
              gl.drawArrays(gl.TRIANGLES, 0, p.count);
            }
            for (const b of Object.values(batches)) {
              if (!b.count) continue;
              bindTex(b.tex);
              gl.bindVertexArray(b.vao);
              gl.drawArraysInstanced(gl.TRIANGLES, 0, b.verts, b.count);
            }
          };
          if (sunOn) depthPass(sunMap, sunMatrix(env, f.eye, basis.f, sunMap.size), 1.4);
          if (roomOn) depthPass(roomMap, roomMatrix(f.eye, roomMap.size), 1.1);
          gl.disable(gl.POLYGON_OFFSET_FILL);
        }

        /* ---------- المشهد ---------- */
        const inline = !hdr;
        if (hdr) post.begin(R.width, R.height, quality);
        else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, R.width, R.height); }
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        /* السما */
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        gl.useProgram(sky.p);
        const t = Math.tan(fovy / 2);
        const U = sky.u;
        gl.uniform3fv(U.uFwd, basis.f);
        gl.uniform3f(U.uRight, basis.r[0] * t * aspect, basis.r[1] * t * aspect, basis.r[2] * t * aspect);
        gl.uniform3f(U.uUp, basis.u[0] * t, basis.u[1] * t, basis.u[2] * t);
        gl.uniform3fv(U.uZenith, env.zenith);
        gl.uniform3fv(U.uHorizon, env.horizon);
        gl.uniform3fv(U.uSunDir, env.skySun);
        gl.uniform3fv(U.uSunGlow, env.sunGlow);
        gl.uniform3fv(U.uCloudColor, env.cloudColor);
        gl.uniform3fv(U.uCloudShade, env.cloudShade);
        gl.uniform1f(U.uNight, env.night);
        gl.uniform1f(U.uCloud, env.cloud);
        gl.uniform1f(U.uTime, f.time);
        gl.uniform1f(U.uExposure, f.exposure);
        gl.uniform1i(U.uInline, inline ? 1 : 0);
        gl.bindVertexArray(emptyVao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        /* العالم */
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.CULL_FACE);
        gl.useProgram(main.p);
        const u = main.u;
        gl.uniformMatrix4fv(u.uViewProj, false, viewProj);
        gl.uniform1i(u.uTex, 0);
        gl.uniform1i(u.uSurf, 1);
        gl.uniform1i(u.uSunMap, 2);
        gl.uniform1i(u.uRoomMap, 3);
        gl.uniform1i(u.uNoise, 4);
        gl.uniform1i(u.uNoise3, 5);
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_3D, noise3Tex);
        gl.uniform3fv(u.uFaceSkin, faceSkin);
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, noiseTex || white);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, sunOn ? sunMap.tex : dummy.tex);
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, roomOn ? roomMap.tex : dummy.tex);
        gl.uniformMatrix4fv(u.uSunMat, false, sunMat);
        gl.uniformMatrix4fv(u.uRoomMat, false, roomMat);
        gl.uniform4f(u.uShadow, sunOn ? 1 : 0, sunOn ? 1 / sunMap.size : 0, roomOn ? 1 : 0, 0.13 / (2 * ROOM_HALF));
        gl.uniform3fv(u.uCam, f.eye);
        gl.uniform3fv(u.uSunDir, env.sunDir);
        gl.uniform3fv(u.uSunColor, env.sunColor);
        gl.uniform3fv(u.uSkyAmb, env.skyAmb);
        gl.uniform3fv(u.uGroundAmb, env.groundAmb);
        gl.uniform3fv(u.uIndoorAmb, env.indoorAmb);
        gl.uniform3fv(u.uFogColor, env.fogColor);
        gl.uniform3fv(u.uZenith, env.zenith);
        gl.uniform3fv(u.uHorizon, env.horizon);
        gl.uniform2fv(u.uFog, env.fog);
        gl.uniform2fv(u.uPanels, f.panels || [0, 0]);
        gl.uniform1f(u.uNight, env.night);
        gl.uniform1f(u.uHighlight, f.highlight || 0);
        gl.uniform1f(u.uTime, f.time);
        gl.uniform1f(u.uExposure, f.exposure);
        gl.uniform1i(u.uInline, inline ? 1 : 0);
        gl.uniform1i(u.uPass, 0);
        const lights = f.lights.length > quality.lights ? nearest(f.lights, f.eye, quality.lights) : f.lights;
        lights.forEach((l, i) => {
          lightPos.set([l.x, l.y, l.z, l.r], i * 4);
          lightCol.set([l.color[0], l.color[1], l.color[2], (l.indoor == null ? 2 : l.indoor ? 1 : 0) + (l.spot ? 4 : 0)], i * 4);
        });
        gl.uniform1i(u.uCount, lights.length);
        if (lights.length) {
          gl.uniform4fv(u.uLightPos, lightPos, 0, lights.length * 4);
          gl.uniform4fv(u.uLightColor, lightCol, 0, lights.length * 4);
        }

        const wet = f.wet || 0;
        let bound = null;
        const material = (name, real) => {
          const r = real || REAL[name] || REAL.plain;
          const key = name + '|' + r[0] + '|' + r[1] + '|' + r[2];
          if (key === bound) return;
          bound = key;
          const m = materials[name] || materials.plain;
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, m.surf || white);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, m.map);
          gl.uniform4f(u.uMat, m.surf ? 1 : 0, m.strength || 0, m.metal || 0, wet);
          gl.uniform4f(u.uReal, r[0], r[1], r[2], quality.detail);
        };
        let draws = 0;
        const glass = [];
        for (const mesh of f.meshes) {
          for (const p of mesh) {
            if (p.tex === 'glass') { glass.push(p); continue; }
            material(p.tex);
            gl.bindVertexArray(p.vao);
            gl.drawArrays(gl.TRIANGLES, 0, p.count);
            draws++;
          }
        }
        const drawBatch = (b) => {
          if (!b.count) return;
          material(b.tex, b.real);
          gl.bindVertexArray(b.vao);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, b.verts, b.count);
          draws++;
        };
        for (const b of Object.values(batches)) drawBatch(b);

        /* ضل دايري تحت الناس لو ضل اللمض مقفول */
        if (blobs.count) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
          gl.enable(gl.POLYGON_OFFSET_FILL);
          gl.polygonOffset(-2, -2);
          gl.uniform1i(u.uPass, 2);
          drawBatch(blobs);
          gl.uniform1i(u.uPass, 0);
          gl.disable(gl.POLYGON_OFFSET_FILL);
          gl.depthMask(true);
          gl.disable(gl.BLEND);
        }
        /* اللي في إيدك بيترسم قدام كل حاجة */
        if (Object.values(held).some((b) => b.count)) {
          gl.depthRange(0, 0.04);
          for (const b of Object.values(held)) drawBatch(b);
          gl.depthRange(0, 1);
        }
        /* الإزاز آخر حاجة */
        if (glass.length) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
          gl.uniform1i(u.uPass, 1);
          for (const p of glass) {
            material('glass');
            gl.bindVertexArray(p.vao);
            gl.drawArrays(gl.TRIANGLES, 0, p.count);
          }
          gl.uniform1i(u.uPass, 0);
          gl.depthMask(true);
          gl.disable(gl.BLEND);
        }
        gl.bindVertexArray(null);

        if (hdr) {
          post.finish({
            q: quality, near: NEAR, far: FAR, tan: [t * aspect, t], exposure: f.exposure,
            bloom: 0.34 + env.night * 0.16, ao: 0.9, time: f.time, grade: f.grade || [1.06, 1.03, 0.32]
          });
        }
        R.stats.draws = draws;
        R.stats.instances = instances;
        R.stats.lights = lights.length;
      }
    };

    function nearest(list, eye, count) {
      return list
        .map((l) => ({ l, d: Math.hypot(l.x - eye[0], l.z - eye[2]) - l.r * (l.spot ? 0.9 : 0.6) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, count)
        .map((x) => x.l);
    }
    R.setQuality('high');
    return R;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
