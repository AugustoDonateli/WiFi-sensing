/* Prepara qualquer scan (o de exemplo ou o do iPhone): junta pontos repetidos, acha o chão, alinha as paredes,
   e desenha dois mapas vistos de cima: onde dá para andar e o que é alto o bastante para fazer sombra. */
(function () {
  'use strict';
  const E = window.Escuro = window.Escuro || {};
  const pausa = () => new Promise((r) => setTimeout(r));
  const CEL = .1;                                // tamanho do quadradinho dos mapas, em metros

  function junta(s, lado) {                      // uma média por cubinho de "lado" metros
    const n = s.tempo.length, P = s.pos; let a = [Infinity, Infinity, Infinity];
    for (let i = 0; i < n * 3; i += 3) for (let k = 0; k < 3; k++) if (P[i + k] < a[k]) a[k] = P[i + k];
    let cap = 1; while (cap < n * 2) cap <<= 1; const tab = new Int32Array(cap).fill(-1), id = new Int32Array(n); let ch = new Float64Array(1 << 16), m = 0;
    for (let i = 0; i < n; i++) {
      const x = Math.floor((P[i * 3] - a[0]) / lado), y = Math.floor((P[i * 3 + 1] - a[1]) / lado), z = Math.floor((P[i * 3 + 2] - a[2]) / lado), c = x + y * 65536 + z * 4294967296;
      let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (cap - 1);
      while (tab[h] >= 0 && ch[tab[h]] !== c) h = (h + 1) & (cap - 1);
      if (tab[h] < 0) { if (m === ch.length) { const b = new Float64Array(m * 2); b.set(ch); ch = b; } tab[h] = m; ch[m++] = c; } id[i] = tab[h];
    }
    const S = new Float32Array(m * 11); for (let j = 0; j < m; j++) S[j * 11 + 9] = 1e9;
    for (let i = 0; i < n; i++) {
      const o = id[i] * 11; for (let k = 0; k < 3; k++) { S[o + k] += P[i * 3 + k]; S[o + 3 + k] += s.cor ? s.cor[i * 3 + k] : 165; if (s.nor) S[o + 6 + k] += s.nor[i * 3 + k]; }
      if (s.tempo[i] < S[o + 9]) S[o + 9] = s.tempo[i]; S[o + 10]++;
    }
    const r = { n: m, pos: new Float32Array(m * 3), cor: new Uint8Array(m * 3), nor: new Float32Array(m * 3), tempo: new Float32Array(m) };
    for (let j = 0; j < m; j++) { const o = j * 11, w = 1 / S[o + 10], q = Math.hypot(S[o + 6], S[o + 7], S[o + 8]) || 1; for (let k = 0; k < 3; k++) { r.pos[j * 3 + k] = S[o + k] * w; r.cor[j * 3 + k] = S[o + 3 + k] * w; r.nor[j * 3 + k] = S[o + 6 + k] / q; } r.tempo[j] = S[o + 9]; }
    return r;
  }

  function menorEixo(c) {                        // direção em que os pontos quase não se espalham (a normal)
    let [a, b, d, e, f, g] = c; const p1 = b * b + d * d + f * f, q = (a + e + g) / 3;
    if (p1 < 1e-18) return a <= e && a <= g ? [1, 0, 0] : e <= g ? [0, 1, 0] : [0, 0, 1];
    const p = Math.sqrt(((a - q) ** 2 + (e - q) ** 2 + (g - q) ** 2 + 2 * p1) / 6), A = (a - q) / p, B = b / p, D = d / p, L = (e - q) / p, F = f / p, H = (g - q) / p;
    const r = Math.max(-1, Math.min(1, (A * (L * H - F * F) - B * (B * H - F * D) + D * (B * F - L * D)) / 2)), l = q + 2 * p * Math.cos(Math.acos(r) / 3 + 2 * Math.PI / 3);
    a -= l; e -= l; g -= l;
    const x1 = [b * f - d * e, d * b - a * f, a * e - b * b], x2 = [b * g - d * f, d * d - a * g, a * f - b * d], x3 = [e * g - f * f, f * d - b * g, b * f - e * d];
    let v = x1, m = 0; for (const x of [x1, x2, x3]) { const s = x[0] * x[0] + x[1] * x[1] + x[2] * x[2]; if (s > m) { m = s; v = x; } }
    m = Math.sqrt(m) || 1; return [v[0] / m, v[1] / m, v[2] / m];
  }
  async function normais(r, caminho) {           // para scans que não trazem para que lado cada superfície olha
    const L = .07, M = new Map(), n = r.n, P = r.pos, ch = (x, y, z) => x + 2048 + (y + 2048) * 4096 + (z + 2048) * 16777216;
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], c = ch(Math.floor(x / L), Math.floor(y / L), Math.floor(z / L)); let s = M.get(c);
      if (!s) M.set(c, s = new Float64Array(10)); s[0]++; s[1] += x; s[2] += y; s[3] += z; s[4] += x * x; s[5] += x * y; s[6] += x * z; s[7] += y * y; s[8] += y * z; s[9] += z * z;
    }
    await pausa();
    const cam = caminho && caminho.length ? caminho : null; let mx = 0, my = 0, mz = 0; for (let i = 0; i < n; i++) { mx += P[i * 3]; my += P[i * 3 + 1]; mz += P[i * 3 + 2]; } mx /= n; my /= n; mz /= n;
    const cache = new Map();
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = Math.floor(x / L), b = Math.floor(y / L), d = Math.floor(z / L), c = ch(a, b, d); let v = cache.get(c);
      if (!v) {
        const s = new Float64Array(10); for (let k = 0; k < 27; k++) { const q = M.get(ch(a + k % 3 - 1, b + (k / 3 | 0) % 3 - 1, d + (k / 9 | 0) - 1)); if (q) for (let j = 0; j < 10; j++) s[j] += q[j]; }
        const w = 1 / s[0], X = s[1] * w, Y = s[2] * w, Z = s[3] * w; v = menorEixo([s[4] * w - X * X, s[5] * w - X * Y, s[6] * w - X * Z, s[7] * w - Y * Y, s[8] * w - Y * Z, s[9] * w - Z * Z]); cache.set(c, v);
      }
      let ox = mx, oy = my, oz = mz;             // a superfície olha para quem escaneou
      if (cam) { const t = r.tempo[i]; let lo = 0, hi = cam.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cam[m].t < t) lo = m + 1; else hi = m; } ox = cam[lo].x; oy = cam[lo].y; oz = cam[lo].z; }
      const s = (ox - x) * v[0] + (oy - y) * v[1] + (oz - z) * v[2] < 0 ? -1 : 1; r.nor[i * 3] = s * v[0]; r.nor[i * 3 + 1] = s * v[1]; r.nor[i * 3 + 2] = s * v[2];
      if (i % 60000 === 0) await pausa();
    }
  }

  /* s: {pos, cor?, nor?, tempo, caminho?}; op.max: quantos pontos o aparelho aguenta */
  E.prepara = async function (s, op) {
    op = op || {}; const max = op.max || 400000, aviso = op.aviso || (() => { });
    let lado = .011, r = junta(s, lado); aviso(.25); await pausa();
    for (let k = 0; k < 4 && r.n > max * 1.08; k++) { lado *= Math.max(1.08, Math.sqrt(r.n / max)); r = junta(s, lado); await pausa(); }
    let cam = (s.caminho || []).map((p) => ({ t: p.t, x: p.x, y: p.y, z: p.z }));
    if (!s.nor) await normais(r, cam); aviso(.6);
    const n = r.n, P = r.pos, N = r.nor;
    // paredes alinhadas com a tela: o ângulo que mais se repete entre elas, contado de 90 em 90 graus
    let sc = 0, ss = 0; for (let i = 0; i < n; i++) { const a = N[i * 3], b = N[i * 3 + 2], w = a * a + b * b; if (w > .8) { const t = 4 * Math.atan2(b, a); sc += Math.cos(t); ss += Math.sin(t); } }
    const ang = Math.atan2(ss, sc) / 4, ca = Math.cos(ang), sa = Math.sin(ang), roda = (A, i) => { const x = A[i], z = A[i + 2]; A[i] = ca * x + sa * z; A[i + 2] = -sa * x + ca * z; };
    if (Math.abs(ang) > .004) { for (let i = 0; i < n; i++) { roda(P, i * 3); roda(N, i * 3); } for (const p of cam) { const x = p.x, z = p.z; p.x = ca * x + sa * z; p.z = -sa * x + ca * z; } }
    // chão: a camada mais baixa com bastante ponto olhando para cima; teto: a mais alta olhando para baixo
    let y0 = Infinity, y1 = -Infinity; for (let i = 1; i < n * 3; i += 3) { if (P[i] < y0) y0 = P[i]; if (P[i] > y1) y1 = P[i]; }
    const nb = Math.ceil((y1 - y0) / .02) + 1, hc = new Float64Array(nb), ht = new Float64Array(nb); for (let i = 0; i < n; i++) { const b = Math.floor((P[i * 3 + 1] - y0) / .02); if (N[i * 3 + 1] > .85) hc[b]++; else if (N[i * 3 + 1] < -.85) ht[b]++; }
    const pico = (h, de, passo) => { const m = Math.max(...h) * .25; for (let i = de; i >= 0 && i < nb; i += passo) if (h[i] >= m && m > 0) { let j = i; while (h[j + passo] > h[j]) j += passo; return y0 + (j + .5) * .02; } return null; };
    const chao = pico(hc, 0, 1) ?? y0, teto = pico(ht, nb - 1, -1);
    const alt = teto !== null && teto - chao > 1.7 ? teto - chao : Math.min(2.6, y1 - chao);
    // tira pontos perdidos (atravessaram a janela ou o espelho): fora da faixa onde estão 99,6% deles
    const faixa = (k) => { const v = new Float32Array(Math.ceil(n / 7)); for (let i = 0, j = 0; i < n; i += 7) v[j++] = P[i * 3 + k]; v.sort(); return [v[Math.floor(v.length * .002)] - .25, v[Math.ceil(v.length * .998) - 1] + .25]; };
    const fx = faixa(0), fz = faixa(2); let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity; const ok = []; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (x < fx[0] || x > fx[1] || z < fz[0] || z > fz[1] || y < chao - .2 || y > chao + alt + .25) continue; ok.push(i); if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (z < mnz) mnz = z; if (z > mxz) mxz = z; }
    const cx = (mnx + mxx) / 2, cz = (mnz + mxz) / 2, m = ok.length; aviso(.75); await pausa();
    const sorteia = E.sorteio(3); for (let i = m - 1; i > 0; i--) { const j = Math.floor(sorteia() * (i + 1)), t = ok[i]; ok[i] = ok[j]; ok[j] = t; }     // embaralha: desenhar só o começo da lista já mostra o quarto todo
    let t0 = Infinity, t1 = -Infinity; for (const i of ok) { if (r.tempo[i] < t0) t0 = r.tempo[i]; if (r.tempo[i] > t1) t1 = r.tempo[i]; }
    const o = { n: m, pos: new Float32Array(m * 3), nor: new Float32Array(m * 3), cor: new Uint8Array(m * 3), tempo: new Float32Array(m), alt, lado, exemplo: !!s.exemplo, semVideo: !!s.semVideo, temCor: !!s.cor, t0, t1 };
    const dt = t1 > t0 ? 1 / (t1 - t0) : 0;
    for (let k = 0; k < m; k++) { const i = ok[k] * 3, j = k * 3; o.pos[j] = P[i] - cx; o.pos[j + 1] = P[i + 1] - chao; o.pos[j + 2] = P[i + 2] - cz; for (let q = 0; q < 3; q++) { o.nor[j + q] = N[i + q]; o.cor[j + q] = r.cor[i + q]; } o.tempo[k] = dt ? (r.tempo[ok[k]] - t0) * dt : 0; }
    if (!dt) { const D = Math.hypot(mxx - mnx, mxz - mnz) / 2 || 1; for (let k = 0; k < m; k++) o.tempo[k] = Math.min(1, Math.hypot(o.pos[k * 3], o.pos[k * 3 + 2]) / D); }  // sem hora: revela do meio para as bordas
    o.caminho = cam.map((p) => ({ t: dt ? (p.t - t0) * dt : 0, x: p.x - cx, y: p.y - chao, z: p.z - cz }));
    o.comodos = (s.comodos || []).map((c) => ({ nome: c.nome, x0: c.x0 - cx, x1: c.x1 - cx }));
    o.min = [mnx - cx, 0, mnz - cz]; o.max = [mxx - cx, alt, mxz - cz];
    o.quina = quinas(o); mapas(o); aviso(1); return o;
  };

  /* quina: 0 numa parede lisa, 1 onde a superfície dobra. É o que desenha os contornos quando o lugar está quase apagado. */
  function quinas(o) {
    const L = .05, M = new Map(), n = o.n, ch = (x, y, z) => x + 2048 + (y + 2048) * 4096 + (z + 2048) * 16777216, P = o.pos, N = o.nor, q = new Float32Array(n), C = new Map();
    for (let i = 0; i < n; i++) { const c = ch(Math.floor(P[i * 3] / L), Math.floor(P[i * 3 + 1] / L), Math.floor(P[i * 3 + 2] / L)); let s = M.get(c); if (!s) M.set(c, s = [0, 0, 0, 0]); s[0] += N[i * 3]; s[1] += N[i * 3 + 1]; s[2] += N[i * 3 + 2]; s[3]++; }
    for (let i = 0; i < n; i++) {
      const a = Math.floor(P[i * 3] / L), b = Math.floor(P[i * 3 + 1] / L), d = Math.floor(P[i * 3 + 2] / L), c = ch(a, b, d); let v = C.get(c);
      if (v === undefined) { let x = 0, y = 0, z = 0, w = 0; for (let k = 0; k < 27; k++) { const s = M.get(ch(a + k % 3 - 1, b + (k / 3 | 0) % 3 - 1, d + (k / 9 | 0) - 1)); if (s) { x += s[0]; y += s[1]; z += s[2]; w += s[3]; } } v = w < 4 ? .3 : Math.max(0, Math.min(1, (1 - Math.hypot(x, y, z) / w - .02) * 3.2)); C.set(c, v); } q[i] = v;
    } return q;
  }

  function mapas(o) {
    const nx = Math.ceil((o.max[0] - o.min[0]) / CEL) + 3, nz = Math.ceil((o.max[2] - o.min[2]) / CEL) + 3, x0 = o.min[0] - CEL * 1.5, z0 = o.min[2] - CEL * 1.5, q = nx * nz;
    const chao = new Uint16Array(q), meio = new Uint16Array(q), baixo = new Uint16Array(q), alto = new Uint16Array(q), cab = new Uint16Array(q), P = o.pos;
    for (let i = 0; i < o.n; i++) {
      const y = P[i * 3 + 1], c = Math.floor((P[i * 3] - x0) / CEL) + nx * Math.floor((P[i * 3 + 2] - z0) / CEL);
      if (y < .07) chao[c]++; else if (y > .12 && y < 1.75) { meio[c]++; if (y < .9) baixo[c]++; } if (y > .95 && y < 1.5) alto[c]++; else if (y > 1.65 && y < 2.05) cab[c]++;
    }
    const v = Float64Array.from(chao).filter((k) => k).sort(), tip = v.length ? v[v.length >> 1] : 1, minimo = Math.max(3, tip * .22);
    const sombra = new Uint8Array(q); for (let i = 0; i < q; i++) sombra[i] = alto[i] >= minimo && cab[i] >= minimo * .7 ? 1 : 0;
    let livre = new Uint8Array(q); const cheio = new Uint8Array(q); for (let i = 0; i < q; i++) cheio[i] = meio[i] >= minimo ? 1 : 0;
    const viz = (A, i, R, f) => { const X = i % nx, Z = (i / nx) | 0; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { if (a * a + b * b > R * R + .5) continue; const u = X + a, w = Z + b; if (u >= 0 && w >= 0 && u < nx && w < nz && f(A[u + w * nx])) return true; } return false; };
    const visto = new Uint8Array(q); for (let i = 0; i < q; i++) visto[i] = chao[i] >= Math.max(1, tip * .08) ? 1 : 0; for (const p of o.caminho) { const c = Math.floor((p.x - x0) / CEL) + nx * Math.floor((p.z - z0) / CEL); if (c >= 0 && c < q) visto[c] = 1; }
    const perto = new Uint8Array(q); for (let i = 0; i < q; i++) perto[i] = visto[i] || viz(visto, i, 2, (k) => k) ? 1 : 0;
    for (let i = 0; i < q; i++) livre[i] = perto[i] && !viz(cheio, i, 2, (k) => k) ? 1 : 0;
    // fica só com o maior pedaço de chão ligado, para ninguém aparecer preso atrás do sofá
    const id = new Int32Array(q).fill(-1); let melhor = -1, tam = 0; for (let i = 0; i < q; i++) { if (!livre[i] || id[i] >= 0) continue; const f = [i]; id[i] = i; for (let k = 0; k < f.length; k++) { const c = f[k]; for (const d of [1, -1, nx, -nx]) { const e = c + d; if (e >= 0 && e < q && livre[e] && id[e] < 0) { id[e] = i; f.push(e); } } } if (f.length > tam) { tam = f.length; melhor = i; } }
    for (let i = 0; i < q; i++) if (id[i] !== melhor) livre[i] = 0;
    if (tam * CEL * CEL < 1.2) { tam = 0; livre.fill(0); }     // menos que isso não é um chão, é um buraco no scan
    o.mapa = { nx, nz, x0, z0, cel: CEL, livre, sombra, cheio, area: tam * CEL * CEL };
  }

  /* caminho mais curto pelo chão livre, já com as quinas alisadas */
  E.rota = function (M, ax, az, bx, bz) {
    const { nx, nz, x0, z0, cel, livre } = M, q = nx * nz, cl = (x, z) => Math.max(0, Math.min(nx - 1, Math.floor((x - x0) / cel))) + nx * Math.max(0, Math.min(nz - 1, Math.floor((z - z0) / cel)));
    const a = E.perto(M, ax, az), b = E.perto(M, bx, bz); if (!a || !b) return []; const I = cl(a.x, a.z), F = cl(b.x, b.z), D = new Float32Array(q).fill(Infinity), de = new Int32Array(q).fill(-1), H = [[0, I]]; D[I] = 0;
    const hx = F % nx, hz = (F / nx) | 0, est = (i) => Math.hypot(i % nx - hx, ((i / nx) | 0) - hz);
    while (H.length) {
      const [, i] = H[0], u = H.pop(); if (H.length) { let k = 0; H[0] = u; for (; ;) { let c = 2 * k + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= H[k][0]) break; const t = H[c]; H[c] = H[k]; H[k] = t; k = c; } }
      if (i === F) break; const X = i % nx, Z = (i / nx) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const x = X + dx, z = Z + dz; if (x < 0 || z < 0 || x >= nx || z >= nz) continue; const j = x + z * nx; if (!livre[j] || (dx && dz && (!livre[X + dx + Z * nx] || !livre[X + z * nx]))) continue; const d = D[i] + (dx && dz ? 1.4142 : 1); if (d < D[j]) { D[j] = d; de[j] = i; let k = H.length; H.push([d + est(j), j]); while (k && H[(k - 1) >> 1][0] > H[k][0]) { const p = (k - 1) >> 1, t = H[p]; H[p] = H[k]; H[k] = t; k = p; } } }
    }
    if (de[F] < 0 && F !== I) return []; const c = []; for (let i = F; i >= 0; i = de[i]) c.push({ x: x0 + (i % nx + .5) * cel, z: z0 + (((i / nx) | 0) + .5) * cel }); c.reverse();
    const reto = (p, w) => { const k = Math.ceil(Math.hypot(w.x - p.x, w.z - p.z) / (cel * .4)); for (let i = 0; i <= k; i++) if (!livre[cl(p.x + (w.x - p.x) * i / (k || 1), p.z + (w.z - p.z) * i / (k || 1))]) return false; return true; };
    const s = [c[0]]; let i = 0; while (i < c.length - 1) { let j = Math.min(c.length - 1, i + 40); while (j > i + 1 && !reto(c[i], c[j])) j--; s.push(c[j]); i = j; } return s;
  };
  E.perto = function (M, x, z) {                 // o pedaço de chão livre mais próximo
    const X = Math.floor((x - M.x0) / M.cel), Z = Math.floor((z - M.z0) / M.cel); if (X >= 0 && Z >= 0 && X < M.nx && Z < M.nz && M.livre[X + Z * M.nx]) return { x, z }; let m = Infinity, r = null;
    for (let i = 0; i < M.livre.length; i++) if (M.livre[i]) { const a = M.x0 + (i % M.nx + .5) * M.cel, b = M.z0 + (((i / M.nx) | 0) + .5) * M.cel, d = (a - x) ** 2 + (b - z) ** 2; if (d < m) { m = d; r = { x: a, z: b }; } } return r;
  };
})();
