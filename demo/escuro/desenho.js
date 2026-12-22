/* O desenho, direto na placa de vídeo (WebGL 2), sem nenhuma biblioteca. */
(function () {
  'use strict';
  const E = window.Escuro = window.Escuro || {};

  const VS_PONTOS = `#version 300 es
  precision highp float; precision highp sampler3D;
  layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNor; layout(location=2) in vec4 aCor; layout(location=3) in float aT;
  uniform mat4 uVP; uniform vec3 uOlho, uMin, uDim, uPessoa; uniform float uPx, uTam, uMaior, uAmb, uFrente, uRaioX, uRastroF, uCorte, uAltCorte, uTemCor; uniform sampler3D uLuz; uniform sampler2D uRastro;
  out vec3 vCor;
  float acaso(int i){ uint n = uint(i) * 747796405u + 2891336453u; n = ((n >> ((n >> 28u) + 4u)) ^ n) * 277803737u; return float((n >> 22u) ^ n) / 4294967295.0; }
  void main(){
    float r = acaso(gl_VertexID); vec3 n = aNor.xyz, d = uOlho - aPos; float dist = length(d); d /= dist;
    float frente = dot(n, d), fica = 1.0;
    // parede vista por trás quase some, para dar para olhar dentro da casa
    if (uCorte > .5 && frente < .03) fica = r < .012 ? .35 : 0.0;
    if (aPos.y > uAltCorte) fica = 0.0;
    // o que está entre o olho e a pessoa abre um buraco
    vec3 ab = uPessoa - uOlho; float k = dot(aPos - uOlho, ab) / dot(ab, ab), dl = length(aPos - uOlho - ab * clamp(k, 0.0, 1.0));
    float abre = uRaioX * (1.0 - smoothstep(.35, .95, dl)) * (1.0 - smoothstep(.86, .94, k)) * step(.0, k); if (r < abre * .93) fica = 0.0;
    if (aT > uFrente) fica = 0.0;
    if (fica == 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vCor = vec3(0.0); return; }
    vec4 luz = texture(uLuz, (aPos + n * .05 - uMin) / uDim); float quente = luz.r, laser = luz.g;
    vec3 L = uPessoa + vec3(0.0, .1, 0.0) - aPos; float ld = length(L), nl = clamp(dot(n, L / ld) * .72 + .28, 0.0, 1.0);
    quente *= mix(.62, nl * 1.25, 1.0 - smoothstep(2.0, 3.4, ld));
    vec3 cor = pow(aCor.rgb, vec3(2.1)); float cinza = dot(cor, vec3(.3, .55, .15)); if (uTemCor < .5) cor = vec3(.42);
    float forma = .30 + .70 * abs(frente);
    float quina = aCor.a, traco = .16 + 1.9 * quina * quina + .55 * quina;
    vec3 c = (mix(vec3(cinza), cor, .30) * .75 + .16) * vec3(.66, .84, 1.0) * (.35 + .65 * forma) * traco * uAmb;
    c += (cor * 1.25 + .035) * vec3(1.0, .80, .56) * quente * 2.6;
    float ponto = smoothstep(r * .55, r * .55 + .18, laser); c += (vec3(cinza) * .5 + .11 + cor * .35) * vec3(.80, .94, 1.0) * ponto * (.45 + laser) * forma;
    if (aPos.y < .06 && uRastroF > 0.0) { float t = texture(uRastro, (aPos.xz - uMin.xz) / uDim.xz).r; c += vec3(1.0, .74, .46) * t * t * .20 * uRastroF; }
    float novo = clamp(1.0 - (uFrente - aT) * 42.0, 0.0, 1.0); c += (vec3(.55, .85, 1.0) * novo * novo * 1.7 + (cor * .8 + .02) * exp(-(uFrente - aT) * 2.6) * .55) * step(uFrente, 1.6);
    vec4 q = uVP * vec4(aPos, 1.0); gl_Position = q; float s = uTam * uPx / q.w; float px = clamp(s, 1.0, uMaior); gl_PointSize = px; vCor = c * fica * min(1.0, s * s + .15);
  }`;
  const FS_PONTOS = `#version 300 es
  precision mediump float; in vec3 vCor; out vec4 o; void main(){ vec2 p = gl_PointCoord - .5; float d = dot(p, p) * 4.0; if (d > 1.0) discard; o = vec4(vCor * (1.12 - .45 * d), 1.0); }`;
  const VS_CORPO = `#version 300 es
  precision highp float; layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in float aBri; uniform mat4 uVP; uniform vec3 uOlho; uniform float uPx, uForca; out vec3 vCor;
  void main(){ vec3 d = normalize(uOlho - aPos); float f = dot(aNor, d); vec4 q = uVP * vec4(aPos, 1.0); gl_Position = q; float s = .0125 * uPx / q.w; gl_PointSize = clamp(s, 1.4, 11.0);
    float borda = pow(max(0.0, 1.0 - abs(f)), 2.2), luz = clamp(dot(aNor, normalize(vec3(.35, .8, .45))) * .5 + .5, 0.0, 1.0); float cheio = smoothstep(-.15, .25, f);
    vCor = (vec3(1.0, .90, .76) * (.13 + .36 * luz * luz) + vec3(1.0, .78, .52) * borda * .42) * (cheio * .92 + .08) * aBri * uForca * min(1.0, s * s * .5 + .25); }`;
  const FS_CORPO = `#version 300 es
  precision mediump float; in vec3 vCor; out vec4 o; void main(){ vec2 p = gl_PointCoord - .5; float d = dot(p, p) * 4.0; if (d > 1.0) discard; o = vec4(vCor * (1.0 - d) * 1.7, 0.0); }`;
  const VS_LINHA = `#version 300 es
  precision highp float; layout(location=0) in vec3 aPos; layout(location=1) in vec4 aCor; uniform mat4 uVP; uniform float uPonto; out vec4 vCor; void main(){ gl_Position = uVP * vec4(aPos, 1.0); gl_PointSize = uPonto; vCor = aCor; }`;
  const FS_LINHA = `#version 300 es
  precision highp float; in vec4 vCor; uniform float uPonto; out vec4 o; void main(){ float a = 1.0; if (uPonto > 1.5) { float d = length(gl_PointCoord - .5) * 2.0; a = smoothstep(1.0, .72, d) * (smoothstep(.50, .62, d) + smoothstep(.34, .22, d)); } o = vec4(vCor.rgb * vCor.a * a, 0.0); }`;
  const VS_TELA = `#version 300 es
  out vec2 v; void main(){ v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }`;
  const FS_DESCE = `#version 300 es
  precision highp float; in vec2 v; uniform sampler2D uT; uniform vec2 uP; uniform float uCorta; out vec4 o;
  void main(){ vec3 c = texture(uT, v).rgb * .4 + (texture(uT, v + uP * vec2(-1.0, -1.0)).rgb + texture(uT, v + uP * vec2(1.0, -1.0)).rgb + texture(uT, v + uP * vec2(-1.0, 1.0)).rgb + texture(uT, v + uP).rgb) * .15; if (uCorta > .5) { if (!(c.r + c.g + c.b < 1e4)) c = vec3(0.0); c = min(c, vec3(6.0)); float m = max(c.r, max(c.g, c.b)); c *= smoothstep(.08, .7, m); } o = vec4(c, 1.0); }`;
  const FS_SOBE = `#version 300 es
  precision highp float; in vec2 v; uniform sampler2D uT; uniform vec2 uP; uniform float uF; out vec4 o;
  void main(){ vec3 c = texture(uT, v).rgb * 4.0; for (int i = 0; i < 4; i++) { float s = i < 2 ? -1.0 : 1.0, t = (i & 1) == 0 ? -1.0 : 1.0; c += texture(uT, v + uP * vec2(s, t)).rgb; c += 2.0 * texture(uT, v + uP * (i < 2 ? vec2(s * t, 0.0) : vec2(0.0, s * t))).rgb; } o = vec4(c / 16.0 * uF, 1.0); }`;
  const FS_FIM = `#version 300 es
  precision highp float; in vec2 v; uniform sampler2D uT, uB; uniform float uBrilho, uEscurece; uniform vec3 uFundo; out vec4 o;
  void main(){ vec3 c = texture(uT, v).rgb + texture(uB, v).rgb * uBrilho; vec2 p = v - .5; c *= 1.0 - dot(p, p) * .55; float m = max(c.r, max(c.g, c.b)); vec3 t = 1.0 - exp(-c * 1.35); float tm = 1.0 - exp(-m * 1.35); c = mix(t, m > 0.0 ? c / m * tm : c, .55); c = pow(c, vec3(1.0 / 2.2)) * uEscurece; c = uFundo + c * (1.0 - uFundo);
    float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); o = vec4(c + (g - .5) / 255.0, 1.0); }`;

  E.mult = (a, b) => { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + l] * b[c * 4 + k]; r[c * 4 + l] = s; } return r; };
  E.camera = (o, f, cima, fov, asp) => {        // olho, direção: devolve a matriz pronta e os eixos (para saber onde o dedo tocou)
    const n = (v) => { const m = Math.hypot(...v) || 1; return v.map((x) => x / m); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; f = n(f); const r = n(X(f, cima)), u = X(r, f), t = Math.tan(fov / 2), N = .05, F = 80, D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -D(r, o), -D(u, o), D(f, o), 1], P = [1 / (t * asp), 0, 0, 0, 0, 1 / t, 0, 0, 0, 0, (F + N) / (N - F), -1, 0, 0, 2 * F * N / (N - F), 0];
    return { vp: E.mult(P, V), o, f, r, u, t, asp, raio: (x, y) => n([0, 1, 2].map((k) => f[k] + r[k] * x * t * asp + u[k] * y * t)) };
  };

  E.Desenho = function (tela) {
    const gl = tela.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('sem webgl2');
    const cor16 = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'), self = this;
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
    const pontos = prog(VS_PONTOS, FS_PONTOS), corpo = prog(VS_CORPO, FS_CORPO), linha = prog(VS_LINHA, FS_LINHA), desce = prog(VS_TELA, FS_DESCE), sobe = prog(VS_TELA, FS_SOBE), fim = prog(VS_TELA, FS_FIM);
    const vazio = gl.createVertexArray(); let nuvem = null, luz = null, C = null, alvo = null, W = 0, H = 0;
    const atr = (l, n, t, norm, passo, d) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, norm, passo, d); };
    const dinam = (tam, f) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, tam, gl.DYNAMIC_DRAW); f(); gl.bindVertexArray(null); return { v, b }; };
    const dLin = dinam(4096 * 28, () => { atr(0, 3, gl.FLOAT, false, 28, 0); atr(1, 4, gl.FLOAT, false, 28, 12); });

    this.poeNuvem = (N, L) => {
      if (nuvem) { gl.deleteBuffer(nuvem.b); gl.deleteVertexArray(nuvem.v); gl.deleteTexture(luz.t); gl.deleteTexture(luz.r); }
      const buf = new ArrayBuffer(N.n * 24), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf); for (let i = 0; i < N.n; i++) { f[i * 6] = N.pos[i * 3]; f[i * 6 + 1] = N.pos[i * 3 + 1]; f[i * 6 + 2] = N.pos[i * 3 + 2]; for (let k = 0; k < 3; k++) { i8[i * 24 + 12 + k] = Math.round(N.nor[i * 3 + k] * 127); u8[i * 24 + 16 + k] = N.cor[i * 3 + k]; } u8[i * 24 + 19] = Math.round((N.quina ? N.quina[i] : .3) * 255); f[i * 6 + 5] = N.tempo[i]; }
      const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW); atr(0, 3, gl.FLOAT, false, 24, 0); atr(1, 4, gl.BYTE, true, 24, 12); atr(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); atr(3, 1, gl.FLOAT, false, 24, 20); gl.bindVertexArray(null);
      // tamanho do ponto: o espaço médio entre eles, medido pela superfície que cobrem
      const cel = new Set(); for (let i = 0; i < N.n; i += 3) cel.add(Math.floor(N.pos[i * 3] / .1) + 1000 + 4000 * (Math.floor(N.pos[i * 3 + 1] / .1) + 100) + 4e6 * (Math.floor(N.pos[i * 3 + 2] / .1) + 1000)); nuvem = { v, b, n: N.n, passo: Math.sqrt(cel.size * .0105 / N.n), temCor: N.temCor };
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, t); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RG16F, L.nx, L.ny, L.nz); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const r = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, r); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16F, L.rx, L.rz); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); luz = { t, r, L };
    };
    this.poeCorpo = (c) => { C = Object.assign(dinam(c.dados.byteLength, () => { atr(0, 3, gl.FLOAT, false, 28, 0); atr(1, 3, gl.FLOAT, false, 28, 12); atr(2, 1, gl.FLOAT, false, 28, 24); }), { c }); };

    function tamanho(w, h) {
      if (alvo && w === W && h === H) return; W = w; H = h; if (alvo) for (const a of [alvo.cena, ...alvo.br]) { gl.deleteTexture(a.t); gl.deleteFramebuffer(a.f); } if (alvo) gl.deleteRenderbuffer(alvo.z);
      const novo = (a, b) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, cor16 ? gl.RGBA16F : gl.RGBA8, a, b); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w: a, h: b }; };
      const cena = novo(w, h), z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); const br = []; let a = w, b = h; for (let i = 0; i < 6 && Math.min(a, b) > 12; i++) { a = Math.max(1, a >> 1); b = Math.max(1, b >> 1); br.push(novo(a, b)); } alvo = { cena, z, br };
    }

    /* q: tudo o que muda a cada quadro */
    this.quadro = (q) => {
      if (gl.isContextLost() || !nuvem) return; tamanho(q.w, q.h); const L = luz.L, cam = q.cam, px = q.h / (2 * cam.t);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, luz.t); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, L.nx, L.ny, L.nz, gl.RG, gl.FLOAT, L.vol); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, luz.r); if (q.rastro > 0) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, L.rx, L.rz, gl.RED, gl.FLOAT, L.rastro);
      gl.bindFramebuffer(gl.FRAMEBUFFER, alvo.cena.f); gl.viewport(0, 0, q.w, q.h); gl.clearColor(0, 0, 0, 1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const n = Math.max(1000, Math.floor(nuvem.n * q.parte)), P = pontos.u; gl.useProgram(pontos.p); gl.uniformMatrix4fv(P.uVP, false, cam.vp); gl.uniform3fv(P.uOlho, cam.o); gl.uniform3fv(P.uMin, L.min); gl.uniform3fv(P.uDim, L.dim); gl.uniform3fv(P.uPessoa, q.pessoa); gl.uniform1f(P.uPx, px); gl.uniform1f(P.uTam, nuvem.passo * q.ponto / Math.sqrt(q.parte)); gl.uniform1f(P.uMaior, Math.max(2, 3.6 * q.dpr * q.ponto / Math.sqrt(q.parte))); gl.uniform1f(P.uAmb, q.ambiente); gl.uniform1f(P.uFrente, q.frente); gl.uniform1f(P.uRaioX, q.raioX); gl.uniform1f(P.uRastroF, q.rastro); gl.uniform1f(P.uCorte, q.corte); gl.uniform1f(P.uAltCorte, q.altCorte); gl.uniform1f(P.uTemCor, nuvem.temCor ? 1 : 0); gl.uniform1i(P.uLuz, 0); gl.uniform1i(P.uRastro, 1);
      gl.bindVertexArray(nuvem.v); gl.drawArrays(gl.POINTS, 0, n);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
      if (q.linhas && q.linhas.length) { gl.useProgram(linha.p); gl.uniformMatrix4fv(linha.u.uVP, false, cam.vp); gl.uniform1f(linha.u.uPonto, 1); gl.bindVertexArray(dLin.v); gl.bindBuffer(gl.ARRAY_BUFFER, dLin.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.linhas.subarray(0, 4096 * 7)); gl.drawArrays(gl.LINES, 0, Math.min(4096, q.linhas.length / 7)); }
      if (q.marcas && q.marcas.length) { gl.useProgram(linha.p); gl.uniformMatrix4fv(linha.u.uVP, false, cam.vp); gl.uniform1f(linha.u.uPonto, 17 * q.dpr); gl.bindVertexArray(dLin.v); gl.bindBuffer(gl.ARRAY_BUFFER, dLin.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.marcas); gl.drawArrays(gl.POINTS, 0, q.marcas.length / 7); }
      if (C && q.corpo > .002) { gl.useProgram(corpo.p); gl.uniformMatrix4fv(corpo.u.uVP, false, cam.vp); gl.uniform3fv(corpo.u.uOlho, cam.o); gl.uniform1f(corpo.u.uPx, px); gl.uniform1f(corpo.u.uForca, q.corpo); gl.bindVertexArray(C.v); gl.bindBuffer(gl.ARRAY_BUFFER, C.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, C.c.dados); gl.drawArrays(gl.POINTS, 0, C.c.n); }
      gl.disable(gl.BLEND); gl.bindVertexArray(vazio); const B = alvo.br, usa = (p, t, a, b) => { gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(p.u.uT, 0); gl.uniform2f(p.u.uP, a / t.w, b / t.h); };
      let de = alvo.cena; B.forEach((t, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h); usa(desce, de, 1, 1); gl.uniform1f(desce.u.uCorta, i === 0 ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); de = t; });
      gl.enable(gl.BLEND); for (let i = B.length - 1; i > 0; i--) { gl.bindFramebuffer(gl.FRAMEBUFFER, B[i - 1].f); gl.viewport(0, 0, B[i - 1].w, B[i - 1].h); usa(sobe, B[i], 1, 1); gl.uniform1f(sobe.u.uF, .82); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, q.w, q.h); usa(fim, alvo.cena, 1, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B[0].t); gl.uniform1i(fim.u.uB, 1); gl.uniform1f(fim.u.uBrilho, .30); gl.uniform1f(fim.u.uEscurece, q.brilho === undefined ? 1 : q.brilho); gl.uniform3f(fim.u.uFundo, .020, .022, .027); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    this.erro = () => gl.getError(); this.gl = gl;
  };
})();
