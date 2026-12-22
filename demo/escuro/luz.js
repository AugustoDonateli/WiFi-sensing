/* A luz que a pessoa carrega. É um cubo de números sobre a casa: quem se mexe acende os cubinhos em volta,
   as paredes fazem sombra, e tudo vai apagando. O laser usa um segundo cubo, que apaga mais devagar. */
(function () {
  'use strict';
  const E = window.Escuro = window.Escuro || {};
  const RAIO = 2.7, LADO = .12, RP = .06;

  E.Luz = function (N) {
    const m = [N.min[0] - .3, -.15, N.min[2] - .3], nx = Math.ceil((N.max[0] - N.min[0] + .6) / LADO), ny = Math.ceil((N.alt + .4) / LADO), nz = Math.ceil((N.max[2] - N.min[2] + .6) / LADO), q = nx * ny * nz, V = new Float32Array(q * 2), ocup = new Uint8Array(q), M = N.mapa;
    for (let i = 0; i < N.n; i++) { const a = Math.floor((N.pos[i * 3] - m[0]) / LADO), b = Math.floor((N.pos[i * 3 + 1] - m[1]) / LADO), c = Math.floor((N.pos[i * 3 + 2] - m[2]) / LADO), j = a + nx * (b + ny * c); if (a >= 0 && b >= 0 && c >= 0 && a < nx && b < ny && c < nz && ocup[j] < 255) ocup[j]++; }
    const rx = Math.ceil((nx * LADO) / RP), rz = Math.ceil((nz * LADO) / RP), T = new Float32Array(rx * rz), vis = new Float32Array(nx * nz);
    Object.assign(this, { min: m, dim: [nx * LADO, ny * LADO, nz * LADO], nx, ny, nz, vol: V, rx, rz, rastro: T, ocup, lado: LADO });
    const S = M.sombra, ve = (ax, az, bx, bz) => { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (M.cel * .7)); for (let i = 1; i < n - 1; i++) { const x = Math.floor((ax + (bx - ax) * i / n - M.x0) / M.cel), z = Math.floor((az + (bz - az) * i / n - M.z0) / M.cel); if (x >= 0 && z >= 0 && x < M.nx && z < M.nz && S[x + z * M.nx]) return 0; } return 1; };
    this.apaga = (dt) => { const a = Math.exp(-dt / .85), b = Math.exp(-dt / 16); for (let i = 0; i < V.length; i += 2) { V[i] *= a; V[i + 1] *= b; } };
    this.zera = (laser) => { if (laser) V.fill(0); else for (let i = 0; i < V.length; i += 2) V[i] = 0; };
    this.acende = (x, z, forca) => {              // a lanterna fica na altura do peito
      if (forca <= .01) return; const x0 = Math.max(0, Math.floor((x - RAIO - m[0]) / LADO)), x1 = Math.min(nx - 1, Math.ceil((x + RAIO - m[0]) / LADO)), z0 = Math.max(0, Math.floor((z - RAIO - m[2]) / LADO)), z1 = Math.min(nz - 1, Math.ceil((z + RAIO - m[2]) / LADO)), f = [[.1, .05], [-.09, .07], [.0, -.11]];
      for (let c = z0; c <= z1; c++) for (let a = x0; a <= x1; a++) { const X = m[0] + (a + .5) * LADO, Z = m[2] + (c + .5) * LADO; let v = 0; if ((X - x) ** 2 + (Z - z) ** 2 < RAIO * RAIO) for (const o of f) v += ve(x + o[0], z + o[1], X, Z); vis[a + c * nx] = v / 3; }
      for (let c = z0; c <= z1; c++) for (let a = x0; a <= x1; a++) { const w = vis[a + c * nx]; if (!w) continue; const X = m[0] + (a + .5) * LADO - x, Z = m[2] + (c + .5) * LADO - z; for (let b = 0; b < ny; b++) { const Y = m[1] + (b + .5) * LADO - 1.15, d = Math.sqrt(X * X + Z * Z + Y * Y * .8) / RAIO; if (d >= 1) continue; const k = 1 - d, e = w * forca * k * k * (1.25 - .25 * k), j = (a + nx * (b + ny * c)) * 2; if (e > V[j]) V[j] = e; } }
    };
    this.pisa = (x, z, forca) => { const a = Math.round((x - m[0]) / RP), c = Math.round((z - m[2]) / RP); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const u = a + i, w = c + j; if (u < 0 || w < 0 || u >= rx || w >= rz) continue; const e = forca * Math.exp(-(i * i + j * j) / 1.1), k = u + w * rx; if (e > T[k]) T[k] = e; } };
    this.apagaRastro = (dt) => { const a = Math.exp(-dt / 40); for (let i = 0; i < T.length; i++) T[i] *= a; };
    /* o raio do laser: atravessa a parede de fora e para na primeira coisa que encontrar lá dentro */
    this.bate = (o, d) => {
      let t0 = 0, t1 = 60; const A = [N.min[0] + .1, -.1, N.min[2] + .1], B = [N.max[0] - .1, N.alt - .16, N.max[2] - .1], fora = [0, 1, 2].some((k) => o[k] < A[k] || o[k] > B[k]); for (let k = 0; k < 3; k++) { let a = ((fora ? A[k] : m[k]) - o[k]) / d[k], b = ((fora ? B[k] : m[k] + this.dim[k]) - o[k]) / d[k]; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); } if (t0 >= t1) return null; if (fora) t1 += .3; let vazio = !fora;
      for (let t = t0 + .01; t < t1; t += LADO * .45) { const a = Math.floor((o[0] + d[0] * t - m[0]) / LADO), b = Math.floor((o[1] + d[1] * t - m[1]) / LADO), c = Math.floor((o[2] + d[2] * t - m[2]) / LADO); if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) continue; if (ocup[a + nx * (b + ny * c)] > 2) { if (vazio) return { a, b, c, p: [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t] }; } else vazio = true; } return null;
    };
    this.pinta = (h, f) => { for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = h.a + i, b = h.b + j, c = h.c + k; if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) continue; const q = (a + nx * (b + ny * c)) * 2 + 1, e = f / (1 + 2 * (i * i + j * j + k * k)); V[q] = Math.min(1, V[q] + e); } };
  };
})();
