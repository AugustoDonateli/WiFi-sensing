/* A pessoa. Nesta etapa ela é DE MENTIRA: anda sozinha pela casa, e o "Wi-Fi" erra a posição dela de propósito,
   no tamanho que a simulação das placas previu. O jeito de andar é desenho, não é medida. */
(function () {
  'use strict';
  const E = window.Escuro = window.Escuro || {};
  const PI = Math.PI, grau = PI / 180;

  // articulações, em metros, numa pessoa de 1,72 m olhando para +z
  const J = { bacia: [0, .94, 0], tronco: [0, 1.08, 0], pescoco: [0, 1.46, -.01], ombroE: [.18, 1.40, -.01], cotE: [.215, 1.12, -.015], pulsoE: [.225, .87, .01], coxaE: [.09, .91, 0], joeE: [.095, .50, .012], tornE: [.092, .085, -.015], dedoE: [.105, .03, .13] };
  for (const k of ['ombro', 'cot', 'pulso', 'coxa', 'joe', 'torn', 'dedo']) { const a = J[k + 'E']; J[k + 'D'] = [-a[0], a[1], a[2]]; }
  // osso: [nome, pai, articulação]
  const O = [['bacia', -1, 'bacia'], ['tronco', 0, 'tronco'], ['cabeca', 1, 'pescoco'], ['bracoE', 1, 'ombroE'], ['anteE', 3, 'cotE'], ['bracoD', 1, 'ombroD'], ['anteD', 5, 'cotD'], ['coxaE', 0, 'coxaE'], ['pernaE', 7, 'joeE'], ['peE', 8, 'tornE'], ['coxaD', 0, 'coxaD'], ['pernaD', 10, 'joeD'], ['peD', 11, 'tornD']];
  const idx = {}; O.forEach((o, i) => idx[o[0]] = i);

  function corpo(n) {
    const F = [], cap = (osso, a, b, ra, rb, sx, sz) => F.push({ osso: idx[osso], a, b, ra, rb, sx: sx || 1, sz: sz || 1 });
    cap('bacia', [0, .92, -.005], [0, 1.02, 0], .118, .112, 1.32, .92); cap('tronco', [0, 1.04, 0], [0, 1.18, .004], .108, .118, 1.26, .86); cap('tronco', [0, 1.20, .004], [0, 1.35, -.005], .124, .118, 1.36, .84);
    cap('tronco', [-.13, 1.405, -.012], [.13, 1.405, -.012], .055, .055); cap('tronco', [0, 1.40, -.01], [0, 1.47, -.008], .064, .054); cap('cabeca', [0, 1.46, -.006], [0, 1.54, .004], .052, .052);
    cap('cabeca', [0, 1.60, .006], [0, 1.645, .002], .074, .080, 1, 1.18); cap('cabeca', [0, 1.555, .03], [0, 1.60, .022], .05, .06);
    for (const l of ['E', 'D']) {
      const s = l === 'E' ? 1 : -1, j = (k) => J[k + l];
      cap('braco' + l, j('ombro'), j('cot'), .052, .039); cap('ante' + l, j('cot'), j('pulso'), .040, .027); cap('ante' + l, [s * .228, .845, .014], [s * .226, .765, .026], .028, .022, .7, 1.35);
      cap('coxa' + l, [s * .088, .87, 0], j('joe'), .084, .055); cap('perna' + l, j('joe'), [s * .094, .30, -.012], .054, .051); cap('perna' + l, [s * .094, .30, -.012], j('torn'), .051, .036);
      cap('pe' + l, [s * .093, .048, -.035], [s * .104, .034, .13], .040, .030, 1.05, 1);
    }
    const area = F.map((f) => PI * (f.ra + f.rb) * (Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1], f.b[2] - f.a[2]) + f.ra + f.rb)), tot = area.reduce((a, b) => a + b), r = E.sorteio(11), P = [], N = [], B = [], R = [];
    const dentro = (f, p) => { const dx = f.b[0] - f.a[0], dy = f.b[1] - f.a[1], dz = f.b[2] - f.a[2], wx = p[0] - f.a[0], wy = p[1] - f.a[1], wz = p[2] - f.a[2], t = Math.max(0, Math.min(1, (wx * dx + wy * dy + wz * dz) / (dx * dx + dy * dy + dz * dz))), R = f.ra + (f.rb - f.ra) * t; return Math.hypot((wx - dx * t) / f.sx, wy - dy * t, (wz - dz * t) / f.sz) < R - .004; };
    F.forEach((f, q) => {
      const D = [f.b[0] - f.a[0], f.b[1] - f.a[1], f.b[2] - f.a[2]], L = Math.hypot(...D) || 1e-6, u = D.map((v) => v / L), aux = Math.abs(u[1]) > .8 ? [1, 0, 0] : [0, 1, 0]; let e1 = [u[1] * aux[2] - u[2] * aux[1], u[2] * aux[0] - u[0] * aux[2], u[0] * aux[1] - u[1] * aux[0]]; const m = Math.hypot(...e1); e1 = e1.map((v) => v / m); const e2 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]];
      const quer = Math.round(n * area[q] / tot * 1.25); for (let i = 0; i < quer; i++) {
        const s = r() * (L + f.ra + f.rb) - f.ra, a = r() * 2 * PI; let t, ny, rr; if (s < 0) { t = 0; ny = s / f.ra; rr = f.ra; } else if (s > L) { t = 1; ny = (s - L) / f.rb; rr = f.rb; } else { t = s / L; ny = 0; rr = f.ra + (f.rb - f.ra) * t; }
        const nr = Math.sqrt(Math.max(0, 1 - ny * ny)), n3 = [0, 1, 2].map((k) => (e1[k] * Math.cos(a) + e2[k] * Math.sin(a)) * nr + u[k] * ny), p = [0, 1, 2].map((k) => f.a[k] + D[k] * t + n3[k] * rr * (k === 0 ? f.sx : k === 2 ? f.sz : 1)); if (F.some((g, w) => w !== q && dentro(g, p))) continue;
        n3[0] /= f.sx; n3[2] /= f.sz; const w = 1 / Math.hypot(...n3); P.push(...p); N.push(n3[0] * w, n3[1] * w, n3[2] * w); B.push(f.osso); R.push(r());
      }
    });
    return { n: B.length, p: new Float32Array(P), q: new Float32Array(N), b: new Uint8Array(B), r: new Float32Array(R) };
  }

  const g = (f, c, w) => { let d = f - c; d -= 2 * PI * Math.round(d / (2 * PI)); return Math.exp(-(d / w) * (d / w)); };
  E.Corpo = function (n) {
    const C = corpo(n), M = O.map(() => new Float64Array(12)), saida = new Float32Array(C.n * 7);     // x y z, nx ny nz, brilho
    this.n = C.n; this.dados = saida;
    /* fase: ponto do passo (0 a 2π); amp: 0 parado, 1 andando; pres: 0 sumiu, 1 inteiro */
    this.pose = function (x, z, rumo, fase, amp, pres, t) {
      const A = O.map(() => [0, 0, 0]), s = Math.sin, c = Math.cos, resp = s(t * 1.7) * .6 * grau;
      for (const [l, f] of [['D', fase], ['E', fase + PI]]) {
        const sinal = l === 'E' ? 1 : -1, w = 2 * PI, coxa = amp * (7 + 23 * c(f)) * grau, joe = (3 + amp * (4 + 13 * g(f, .14 * w, .5) + 56 * g(f, .73 * w, .72))) * grau, pe = amp * (-17 * g(f, .62 * w, .42) + 7 * g(f, .42 * w, .7) + 6 * g(f, .97 * w, .5)) * grau;
        A[idx['coxa' + l]] = [-coxa, 0, sinal * .6 * grau]; A[idx['perna' + l]] = [joe, 0, 0]; A[idx['pe' + l]] = [coxa - joe - pe * 1.0 + (joe - coxa) * .82, 0, 0];
        A[idx['braco' + l]] = [amp * (2 + 21 * c(f)) * grau, 0, sinal * (5 + resp) * grau]; A[idx['ante' + l]] = [-(9 + amp * (17 - 11 * c(f))) * grau, 0, 0];
      }
      A[0] = [0, amp * 5.5 * c(fase) * grau * -1, amp * 2.2 * s(fase) * grau]; A[1] = [(1.5 + amp * 3) * grau + resp * .4, amp * 9 * c(fase) * grau, amp * -2.4 * s(fase) * grau]; A[2] = [-(1.5 + amp * 2) * grau, amp * -3.5 * c(fase) * grau, 0];
      for (let i = 0; i < O.length; i++) {
        const [rx, ry, rz] = A[i], a = c(rx), b = s(rx), d = c(ry), e = s(ry), f = c(rz), h = s(rz), pai = O[i][1], j = J[O[i][2]], m = M[i];
        const L = [d * f + e * b * h, -d * h + e * b * f, e * a, a * h, a * f, -b, -e * f + d * b * h, e * h + d * b * f, d * a];
        if (pai < 0) { for (let k = 0; k < 9; k++) m[k] = L[k]; m[9] = amp * .022 * s(fase); m[10] = j[1]; m[11] = 0; }
        else { const p = M[pai], o = J[O[pai][2]], v = [j[0] - o[0], j[1] - o[1], j[2] - o[2]]; for (let r = 0; r < 3; r++) { for (let k = 0; k < 3; k++) m[r * 3 + k] = p[r * 3] * L[k] + p[r * 3 + 1] * L[3 + k] + p[r * 3 + 2] * L[6 + k]; m[9 + r] = p[r * 3] * v[0] + p[r * 3 + 1] * v[1] + p[r * 3 + 2] * v[2] + p[9 + r]; } }
      }
      let chao = 1e9; for (const l of ['E', 'D']) for (const q of [[.093, .008, -.06], [.104, .004, .15]]) { const m = M[idx['pe' + l]], o = J['torn' + l], y = m[3] * ((l === 'E' ? 1 : -1) * q[0] - o[0]) + m[4] * (q[1] - o[1]) + m[5] * (q[2] - o[2]) + m[10]; if (y < chao) chao = y; }
      const cr = c(rumo), sr = s(rumo), P = C.p, N = C.q, some = 1 - pres;
      for (let i = 0, k = 0; i < C.n; i++, k += 7) {
        const m = M[C.b[i]], o = J[O[C.b[i]][2]], px = P[i * 3] - o[0], py = P[i * 3 + 1] - o[1], pz = P[i * 3 + 2] - o[2], nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], R = C.r[i];
        let X = m[0] * px + m[1] * py + m[2] * pz + m[9], Y = m[3] * px + m[4] * py + m[5] * pz + m[10] - chao, Z = m[6] * px + m[7] * py + m[8] * pz + m[11], A1 = m[0] * nx + m[1] * ny + m[2] * nz, B1 = m[3] * nx + m[4] * ny + m[5] * nz, C1 = m[6] * nx + m[7] * ny + m[8] * nz;
        let wx = x + cr * X + sr * Z, wz = z - sr * X + cr * Z, br = 1;
        if (some > .001) {                         // ao congelar, o corpo se desfaz em poeira que cai; ao andar, ela volta
          const u = Math.max(0, Math.min(1, some * 1.75 - R * .75)), a = R * 40 + i, e = u * u; wx += Math.sin(a) * e * .34 + Math.sin(t * .9 + a) * e * .05; wz += Math.cos(a * 1.3) * e * .34; Y = Y * (1 - e * .82) + e * .03 * (1 + Math.sin(a * 2.1)); br = Math.pow(1 - u, 1.6);
        }
        saida[k] = wx; saida[k + 1] = Y; saida[k + 2] = wz; saida[k + 3] = cr * A1 + sr * C1; saida[k + 4] = B1; saida[k + 5] = -sr * A1 + cr * C1; saida[k + 6] = br;
      }
    };
  };

  /* A caminhada de mentira e o que o Wi-Fi "acharia" dela */
  E.Passeio = function (M, semente) {
    const r = E.sorteio(semente || 5), normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * PI * r()), livres = []; for (let i = 0; i < M.livre.length; i++) if (M.livre[i]) livres.push(i);
    const meio = livres.length ? livres[Math.floor(livres.length * .3)] : 0, px = M.x0 + (meio % M.nx + .5) * M.cel, pz = M.z0 + (((meio / M.nx) | 0) + .5) * M.cel;
    const p = this; Object.assign(p, { t: 0, x: px, z: pz, v: 0, ritmo: .9, rota: [], espera: 0, e1: 0, e2: 0, fx: px, fz: pz, rumo: 0, fase: 0, amp: 0, pres: 1, parado: 0, mov: 0, erro: .45, congelado: false, sozinho: true });
    p.vaiPara = (x, z) => { const c = E.rota(M, p.x, p.z, x, z); if (c.length > 1) { p.rota = c.slice(1); p.espera = 0; return c[c.length - 1]; } return null; };
    p.passo = (dt) => {
      p.t += dt; let querer = 0;
      if (!p.congelado && livres.length) {
        if (p.rota.length) querer = p.ritmo; else if (p.sozinho) { p.espera -= dt; if (p.espera <= 0) { for (let k = 0; k < 12 && !p.rota.length; k++) { const i = livres[Math.floor(r() * livres.length)], x = M.x0 + (i % M.nx + .5) * M.cel, z = M.z0 + (((i / M.nx) | 0) + .5) * M.cel; if (Math.hypot(x - p.x, z - p.z) > 1.3) { const c = E.rota(M, p.x, p.z, x, z); if (c.length > 1) p.rota = c.slice(1); } } p.ritmo = .7 + r() * .4; p.espera = r() < .42 ? 2.5 + r() * 4 : 0; } }
      }
      p.v += (querer - p.v) * Math.min(1, dt * (querer ? 4 : 9)); if (p.v < .02) p.v = 0; let anda = p.v * dt;
      while (anda > 0 && p.rota.length) { const a = p.rota[0], d = Math.hypot(a.x - p.x, a.z - p.z); if (d <= anda) { p.x = a.x; p.z = a.z; anda -= d; p.rota.shift(); } else { p.x += (a.x - p.x) / d * anda; p.z += (a.z - p.z) / d * anda; anda = 0; } }
      p.mov = Math.min(1, p.v / .7); const s = p.erro / 1.177, k = dt / 2.2;
      if (p.mov > .15) { p.e1 += -p.e1 * k + s * Math.sqrt(2 * k) * normal(); p.e2 += -p.e2 * k + s * Math.sqrt(2 * k) * normal(); p.parado = 0; } else p.parado += dt;
      if (p.mov > .1) {
        const q = p.erro > .01 ? E.perto(M, p.x + p.e1, p.z + p.e2) || p : p; let dx = (q.x - p.fx), dz = (q.z - p.fz); const f = 1 - Math.exp(-dt / (p.erro > .01 ? .55 : .05)); dx *= f; dz *= f; const d = Math.hypot(dx, dz), m = 1.7 * dt, w = d > m ? m / d : 1; p.fx += dx * w; p.fz += dz * w; const and = d * w; p.fase += and / 1.34 * 2 * PI;
        if (and > dt * .12) { let a = Math.atan2(dx, dz) - p.rumo; a -= 2 * PI * Math.round(a / (2 * PI)); p.rumo += a * Math.min(1, dt * 6); }
        p.amp += (Math.min(1, and / dt / .75) - p.amp) * Math.min(1, dt * 5);
      } else p.amp += -p.amp * Math.min(1, dt * 6);
      if (p.mov > .15) p.pres = Math.min(1, p.pres + dt / .7); else if (p.parado > .55) p.pres = Math.max(0, p.pres - dt / 1.9);
    };
  };
})();
