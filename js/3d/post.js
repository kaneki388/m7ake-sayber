/* أهداف الرسم ومؤثرات التصوير: ‏MSAA، ظلال الأركان، التوهج، ضبط الألوان، وتنعيم الحواف */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;

  function texture(gl, format, w, h, filter) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function renderbuffer(gl, format, w, h, samples) {
    const r = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, r);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h);
    return r;
  }
  function framebuffer(gl, color, depth, isBuffer) {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    const attach = (point, obj) => {
      if (isBuffer) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, point, gl.RENDERBUFFER, obj);
      else gl.framebufferTexture2D(gl.FRAMEBUFFER, point, gl.TEXTURE_2D, obj, 0);
    };
    if (color) attach(gl.COLOR_ATTACHMENT0, color);
    else { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
    if (depth) attach(gl.DEPTH_ATTACHMENT, depth);
    return f;
  }

  /* خريطة ضل: عمق بيتقارن في كارت الشاشة عشان الحواف تبقى ناعمة */
  G.depthMap = (gl, size) => {
    const tex = texture(gl, gl.DEPTH_COMPONENT24, size, size, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const fbo = framebuffer(gl, null, tex);
    gl.clearDepth(1);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex, fbo, size, free() { gl.deleteTexture(tex); gl.deleteFramebuffer(fbo); } };
  };

  G.createPost = (gl, program) => {
    const S = G.Shaders;
    const programs = {
      ao: program(S.FULL_VS, S.AO_FS), blur: program(S.FULL_VS, S.BLUR_FS),
      down: program(S.FULL_VS, S.DOWN_FS), up: program(S.FULL_VS, S.UP_FS),
      final: program(S.FULL_VS, S.FINAL_FS), fxaa: program(S.FULL_VS, S.FXAA_FS)
    };
    const vao = gl.createVertexArray();
    const COLOR = gl.R11F_G11F_B10F;
    const maxSamples = Math.max(0, ...Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER, COLOR, gl.SAMPLES) || [0]));
    let T = null;

    function free() {
      if (!T) return;
      for (const t of T.textures) gl.deleteTexture(t);
      for (const f of T.fbos) gl.deleteFramebuffer(f);
      for (const r of T.buffers) gl.deleteRenderbuffer(r);
      T = null;
    }
    function build(w, h, q) {
      free();
      const textures = [], fbos = [], buffers = [];
      const tex = (f, a, b, filter) => { const t = texture(gl, f, a, b, filter); textures.push(t); return t; };
      const fb = (c, d, isBuffer) => { const f = framebuffer(gl, c, d, isBuffer); fbos.push(f); return f; };
      const color = tex(COLOR, w, h, gl.LINEAR);
      const depth = tex(gl.DEPTH_COMPONENT24, w, h, gl.NEAREST);
      const resolve = fb(color, depth);
      const samples = Math.min(q.samples, maxSamples);
      let scene = resolve;
      if (samples > 1) {
        const c = renderbuffer(gl, COLOR, w, h, samples), d = renderbuffer(gl, gl.DEPTH_COMPONENT24, w, h, samples);
        buffers.push(c, d);
        scene = fb(c, d, true);
      }
      T = { key: [w, h, q.name].join(':'), w, h, color, depth, resolve, scene, samples, textures, fbos, buffers, bloom: [] };
      if (q.ao) {
        const aw = Math.max(1, w >> 1), ah = Math.max(1, h >> 1);
        const raw = tex(gl.R8, aw, ah, gl.NEAREST), blur = tex(gl.R8, aw, ah, gl.LINEAR);
        T.ao = { w: aw, h: ah, raw, blur, rawF: fb(raw), blurF: fb(blur) };
      }
      let bw = w, bh = h;
      for (let i = 0; i < q.bloom; i++) {
        bw = Math.max(1, bw >> 1); bh = Math.max(1, bh >> 1);
        const t = tex(COLOR, bw, bh, gl.LINEAR);
        T.bloom.push({ w: bw, h: bh, tex: t, f: fb(t) });
      }
      if (q.fxaa) { const t = tex(gl.RGBA8, w, h, gl.LINEAR); T.ldr = { tex: t, f: fb(t) }; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
    const pass = (fbo, w, h) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, w, h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const use = (p) => { gl.useProgram(p.p); return p.u; };

    return {
      free,
      /* ابدأ رسم المشهد في الهدف الداخلي */
      begin(w, h, q) {
        if (!T || T.key !== [w, h, q.name].join(':')) build(w, h, q);
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.scene);
        gl.viewport(0, 0, w, h);
      },
      /* o: {q, near, far, tan, exposure, bloom, ao, time, grade} */
      finish(o) {
        const { w, h } = T;
        if (T.samples > 1) {
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.scene);
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.resolve);
          gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
          gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
        }
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        gl.disable(gl.BLEND);
        gl.bindVertexArray(vao);
        /* مفيش خامة من أهداف الرسم متسابة مربوطة */
        for (let i = 0; i < 4; i++) bind(i, null);

        if (T.ao) {
          let u = use(programs.ao);
          bind(0, T.depth);
          gl.uniform1i(u.uDepth, 0);
          gl.uniform2f(u.uNearFar, o.near, o.far);
          gl.uniform2f(u.uTan, o.tan[0], o.tan[1]);
          gl.uniform2f(u.uTexel, 1 / w, 1 / h);
          gl.uniform1f(u.uRadius, 0.5);
          gl.uniform1f(u.uIntensity, 1.35);
          gl.uniform1i(u.uSamples, o.q.ao);
          pass(T.ao.rawF, T.ao.w, T.ao.h);
          u = use(programs.blur);
          bind(1, T.ao.raw);
          gl.uniform1i(u.uDepth, 0);
          gl.uniform1i(u.uSrc, 1);
          gl.uniform2f(u.uNearFar, o.near, o.far);
          gl.uniform2f(u.uTexel, 1 / T.ao.w, 1 / T.ao.h);
          pass(T.ao.blurF, T.ao.w, T.ao.h);
          bind(0, null);
          bind(1, null);
        }

        const B = T.bloom;
        if (B.length) {
          let u = use(programs.down);
          gl.uniform1i(u.uSrc, 0);
          let src = { tex: T.color, w, h };
          B.forEach((m, i) => {
            bind(0, src.tex);
            gl.uniform2f(u.uTexel, 1 / src.w, 1 / src.h);
            gl.uniform1f(u.uThreshold, i === 0 ? 1.05 : 0);
            pass(m.f, m.w, m.h);
            src = m;
          });
          u = use(programs.up);
          gl.uniform1i(u.uSrc, 0);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          for (let i = B.length - 2; i >= 0; i--) {
            bind(0, B[i + 1].tex);
            gl.uniform2f(u.uTexel, 1 / B[i + 1].w, 1 / B[i + 1].h);
            pass(B[i].f, B[i].w, B[i].h);
          }
          gl.disable(gl.BLEND);
          bind(0, null);
        }

        const u = use(programs.final);
        bind(0, T.color);
        bind(1, B.length ? B[0].tex : null);
        bind(2, T.ao ? T.ao.blur : null);
        gl.uniform1i(u.uSrc, 0);
        gl.uniform1i(u.uBloom, 1);
        gl.uniform1i(u.uAO, 2);
        gl.uniform4f(u.uPost, o.exposure, B.length ? o.bloom / B.length : 0, T.ao ? o.ao : 0, o.time % 17);
        gl.uniform3fv(u.uGrade, o.grade);
        pass(T.ldr ? T.ldr.f : null, w, h);
        for (let i = 0; i < 3; i++) bind(i, null);

        if (T.ldr) {
          const f = use(programs.fxaa);
          bind(0, T.ldr.tex);
          gl.uniform1i(f.uSrc, 0);
          gl.uniform2f(f.uTexel, 1 / w, 1 / h);
          pass(null, w, h);
          bind(0, null);
        }
        gl.bindVertexArray(null);
      }
    };
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
