/* Lê o scan do iPhone dentro do próprio navegador. Nada é enviado para lugar nenhum.
   Entende a gravação do aplicativo Stray Scanner (.zip ou a pasta) e arquivos .ply de qualquer aplicativo. */
(function () {
  'use strict';
  const E = window.Escuro = window.Escuro || {};
  const pausa = () => new Promise((r) => setTimeout(r));
  const erro = (m) => Object.assign(new Error(m), { paraMostrar: true });
  const abre = async (blob, tipo) => new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream(tipo))).arrayBuffer());

  async function lerZip(arq) {                   // só o índice; cada arquivo de dentro é aberto quando precisar
    const fim = Math.min(arq.size, 65557 + 20), v = new DataView(await arq.slice(arq.size - fim).arrayBuffer()); let p = v.byteLength - 22; while (p >= 0 && v.getUint32(p, true) !== 0x06054b50) p--;
    if (p < 0) throw erro('Este .zip parece incompleto. Exporte de novo pelo aplicativo.');
    let n = v.getUint16(p + 10, true), tam = v.getUint32(p + 12, true), ini = v.getUint32(p + 16, true);
    if ((n === 0xffff || ini === 0xffffffff) && p >= 20 && v.getUint32(p - 20, true) === 0x07064b50) { const a = Number(v.getBigUint64(p - 12, true)), z = new DataView(await arq.slice(a, a + 56).arrayBuffer()); n = Number(z.getBigUint64(32, true)); tam = Number(z.getBigUint64(40, true)); ini = Number(z.getBigUint64(48, true)); }
    const d = new DataView(await arq.slice(ini, ini + tam).arrayBuffer()), M = new Map(), txt = new TextDecoder(); let o = 0;
    for (let i = 0; i < n && o + 46 <= d.byteLength; i++) {
      const met = d.getUint16(o + 10, true), nl = d.getUint16(o + 28, true), xl = d.getUint16(o + 30, true), cl = d.getUint16(o + 32, true); let c = d.getUint32(o + 20, true), u = d.getUint32(o + 24, true), l = d.getUint32(o + 42, true); const nome = txt.decode(new Uint8Array(d.buffer, d.byteOffset + o + 46, nl));
      for (let x = o + 46 + nl, f = x + xl; x + 4 <= f;) { const id = d.getUint16(x, true), s = d.getUint16(x + 2, true); if (id === 1) { let y = x + 4; if (u === 0xffffffff) { u = Number(d.getBigUint64(y, true)); y += 8; } if (c === 0xffffffff) { c = Number(d.getBigUint64(y, true)); y += 8; } if (l === 0xffffffff) l = Number(d.getBigUint64(y, true)); } x += 4 + s; }
      o += 46 + nl + xl + cl; if (nome.endsWith('/') || nome.includes('__MACOSX')) continue;
      M.set(nome, async (tipo) => { const h = new DataView(await arq.slice(l, l + 30).arrayBuffer()), a = l + 30 + h.getUint16(26, true) + h.getUint16(28, true), b = arq.slice(a, a + c); if (met === 0) return new Blob([b], { type: tipo }); if (met !== 8) throw erro('Este .zip usa uma compactação que a página não conhece.'); return new Blob([await abre(b, 'deflate-raw')], { type: tipo }); });
    }
    return M;
  }

  async function png(blob) {                     // o navegador reduz PNG de 16 bits para 8; aqui lemos os milímetros inteiros
    const b = new Uint8Array(await blob.arrayBuffer()), d = new DataView(b.buffer); if (d.getUint32(0) !== 0x89504e47) throw erro('Uma imagem de profundidade veio estragada.');
    const w = d.getUint32(16), h = d.getUint32(20), bits = b[24]; if (b[25] !== 0 || b[28] !== 0 || (bits !== 16 && bits !== 8)) throw erro('Formato de profundidade diferente do esperado.');
    const partes = []; for (let o = 8; o < b.length;) { const n = d.getUint32(o); if (d.getUint32(o + 4) === 0x49444154) partes.push(b.subarray(o + 8, o + 8 + n)); o += 12 + n; }
    const r = await abre(new Blob(partes), 'deflate'), bp = bits / 8, L = w * bp, out = new Uint16Array(w * h); let ant = new Uint8Array(L);
    for (let y = 0; y < h; y++) {
      const f = r[y * (L + 1)], c = r.subarray(y * (L + 1) + 1, (y + 1) * (L + 1));
      for (let x = 0; x < L; x++) { const a = x >= bp ? c[x - bp] : 0, u = ant[x], q = x >= bp ? ant[x - bp] : 0; if (f === 1) c[x] += a; else if (f === 2) c[x] += u; else if (f === 3) c[x] += (a + u) >> 1; else if (f === 4) { const p = a + u - q, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - q); c[x] += pa <= pb && pa <= pc ? a : pb <= pc ? u : q; } }
      for (let x = 0; x < w; x++) out[y * w + x] = bp === 2 ? c[x * 2] << 8 | c[x * 2 + 1] : c[x]; ant = c;
    }
    return { w, h, v: out };
  }

  async function video(abreVideo) {              // as cores vêm do vídeo; se o navegador não abrir esse vídeo, segue sem cor
    try {
      const url = URL.createObjectURL(await abreVideo('video/mp4')), v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
      await new Promise((ok, nao) => { const t = setTimeout(() => nao(new Error('demorou')), 12000); v.onloadeddata = () => { clearTimeout(t); ok(); }; v.onerror = () => { clearTimeout(t); nao(new Error('sem suporte')); }; v.load(); const q = v.play(); if (q) q.then(() => v.pause(), () => { }); });   // o Safari só mostra imagem depois de um play
      const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d', { willReadFrequently: true });
      return { largura: v.videoWidth, dur: v.duration, async quadro(t) { await new Promise((ok, nao) => { const k = setTimeout(() => nao(new Error('demorou')), 4000); v.onseeked = () => { clearTimeout(k); ok(); }; v.currentTime = Math.max(0, Math.min(v.duration - .02, t)); }); x.drawImage(v, 0, 0, 256, 192); return x.getImageData(0, 0, 256, 192).data; }, fecha() { URL.revokeObjectURL(url); v.removeAttribute('src'); } };
    } catch (e) { return null; }
  }

  async function stray(M, aviso) {
    const nomes = [...M.keys()], od = nomes.find((n) => /(^|\/)odometry\.csv$/i.test(n)); if (!od) return null; const base = od.slice(0, -'odometry.csv'.length);
    const lin = (await (await M.get(od)('text/csv')).text()).trim().split(/\r?\n/), cab = lin[0].split(',').map((s) => s.trim()), col = (n) => cab.indexOf(n), K = ['timestamp', 'frame', 'x', 'y', 'z', 'qx', 'qy', 'qz', 'qw'].map(col); if (K.some((k) => k < 0)) throw erro('O arquivo do caminho (odometry.csv) não tem as colunas esperadas.');
    let fixa = null; if (col('fx') < 0) { const m = M.get(base + 'camera_matrix.csv'); if (!m) throw erro('Falta o arquivo camera_matrix.csv nesta gravação.'); const q = (await (await m('text/csv')).text()).trim().split(/\s*[\n,]\s*/).map(Number); fixa = [q[0], q[4], q[2], q[5]]; }
    const Q = lin.slice(1).map((l) => { const c = l.split(','), v = K.map((k) => +c[k]); return { t: v[0], f: c[K[1]].trim(), x: v[2], y: v[3], z: v[4], q: v.slice(5), i: fixa || ['fx', 'fy', 'cx', 'cy'].map((k) => +c[col(k)]) }; }).filter((p) => isFinite(p.t + p.x + p.y + p.z)); if (Q.length < 5) throw erro('A gravação é curta demais. Grave pelo menos uns 30 segundos.');
    const caminho = Q.map((p) => ({ t: p.t, x: p.x, y: p.y, z: p.z })), usar = Math.min(Q.length, 420), sel = []; for (let k = 0; k < usar; k++) sel.push(Q[Math.floor((k + .5) * Q.length / usar)]);
    const V = M.has(base + 'rgb.mp4') ? await video(M.get(base + 'rgb.mp4')) : null, dur = Q[Q.length - 1].t - Q[0].t; let vivo = !!V, falhas = 0;
    const cada = V ? V.dur * 60 / Math.max(1, +Q[Q.length - 1].f) : 0, N = Math.round(cada), exato = N >= 1 && Math.abs(cada - N) < .1 * N && N <= 12;   // o aplicativo pode guardar 1 a cada N quadros; o quadro f fica no instante f*N/60 do vídeo
    const noVideo = (p) => exato ? +p.f * N / 60 + .004 : (p.t - Q[0].t) * (V.dur / dur);
    let n = 0, cap = 1 << 18, pos = new Float32Array(cap * 3), cor = V ? new Uint8Array(cap * 3) : null, tempo = new Float64Array(cap); const passo = Math.max(2, Math.ceil(Math.sqrt(sel.length * 49152 / 3.2e6)));   // uma gravação longa não pode estourar a memória do iPhone
    const cresce = () => { const m = (T, a, k) => { const b = new T(cap * k); b.set(a); return b; }; cap *= 2; pos = m(Float32Array, pos, 3); tempo = m(Float64Array, tempo, 1); if (cor) cor = m(Uint8Array, cor, 3); };
    for (let k = 0; k < sel.length; k++) {
      const p = sel[k], a = M.get(base + 'depth/' + p.f + '.png'); if (!a) { falhas++; continue; }
      const D = await png(await a()), cf = M.get(base + 'confidence/' + p.f + '.png'), C = cf ? await png(await cf()) : null, w = D.w, h = D.h; let img = null; if (vivo) try { img = await V.quadro(noVideo(p)); } catch (e) { vivo = false; }
      const W = V && Math.abs(V.largura / 2 / p.i[2] - 1) < .12 ? V.largura : [1920, 1280, 1440, 3840, 4032].reduce((m, x) => Math.abs(x - 2 * p.i[2]) < Math.abs(m - 2 * p.i[2]) ? x : m), s = w / W, fx = p.i[0] * s, fy = p.i[1] * s, cx = p.i[2] * s, cy = p.i[3] * s, [a1, b1, c1, d1] = p.q;
      const R = [1 - 2 * (b1 * b1 + c1 * c1), 2 * (a1 * b1 - c1 * d1), 2 * (a1 * c1 + b1 * d1), 2 * (a1 * b1 + c1 * d1), 1 - 2 * (a1 * a1 + c1 * c1), 2 * (b1 * c1 - a1 * d1), 2 * (a1 * c1 - b1 * d1), 2 * (b1 * c1 + a1 * d1), 1 - 2 * (a1 * a1 + b1 * b1)];
      for (let y = 1 + (k / passo | 0) % passo; y < h - 1; y += passo) for (let x = 1 + k % passo; x < w - 1; x += passo) {
        const i = y * w + x, mm = D.v[i]; if (mm < 150 || mm > 5000 || (C && C.v[i] < 1)) continue; const lim = 30 + mm * .035; if (Math.abs(D.v[i - 1] - mm) > lim || Math.abs(D.v[i + 1] - mm) > lim || Math.abs(D.v[i - w] - mm) > lim || Math.abs(D.v[i + w] - mm) > lim) continue;   // na quina, o LiDAR inventa pontos no ar
        const z = mm / 1000, X = (x + .5 - cx) * z / fx, Y = (y + .5 - cy) * z / fy; if (n === cap) cresce(); const o = n * 3; pos[o] = R[0] * X + R[1] * Y + R[2] * z + p.x; pos[o + 1] = R[3] * X + R[4] * Y + R[5] * z + p.y; pos[o + 2] = R[6] * X + R[7] * Y + R[8] * z + p.z; tempo[n++] = p.t;
        if (img) { const j = (Math.min(191, Math.floor((y + .5) * 192 / h)) * 256 + Math.min(255, Math.floor((x + .5) * 256 / w))) * 4; cor[o] = img[j]; cor[o + 1] = img[j + 1]; cor[o + 2] = img[j + 2]; } else if (cor) cor[o] = cor[o + 1] = cor[o + 2] = 165;
      }
      if (k % 3 === 0) { aviso((k + 1) / sel.length, V ? 'Montando o lugar com as cores do vídeo' : 'Montando o lugar'); await pausa(); }
    }
    if (V) V.fecha(); if (!n) throw erro(falhas ? 'Não achei as imagens de profundidade. Esse iPhone tem LiDAR?' : 'A gravação não tem nenhum ponto confiável. Tente com mais luz e mais devagar.');
    return { pos: pos.subarray(0, n * 3), cor: cor && cor.subarray(0, n * 3), tempo: tempo.subarray(0, n), caminho, segundos: dur, quadros: Q.length, semVideo: !V && M.has(base + 'rgb.mp4') };
  }

  async function ply(arq, aviso) {
    const cab = new TextDecoder('latin1').decode(await arq.slice(0, 65536).arrayBuffer()), f = cab.indexOf('end_header'); if (!/^ply/.test(cab) || f < 0) throw erro('Este arquivo .ply não abriu. Tente exportar de novo.');
    const ini = cab.indexOf('\n', f) + 1, L = cab.slice(0, f).split(/\r?\n/), el = []; let fmt = ''; for (const l of L) { const p = l.trim().split(/\s+/); if (p[0] === 'format') fmt = p[1]; else if (p[0] === 'element') el.push({ nome: p[1], n: +p[2], c: [] }); else if (p[0] === 'property') el[el.length - 1].c.push(p[1] === 'list' ? { lista: [p[2], p[3]], nome: p[4] } : { tipo: p[1], nome: p[2] }); }
    const V = el[0]; if (!V || V.nome !== 'vertex' || V.c.some((c) => c.lista)) throw erro('Este .ply é de um tipo que a página não conhece.');
    const T = { char: ['getInt8', 1], int8: ['getInt8', 1], uchar: ['getUint8', 1], uint8: ['getUint8', 1], short: ['getInt16', 2], int16: ['getInt16', 2], ushort: ['getUint16', 2], uint16: ['getUint16', 2], int: ['getInt32', 4], int32: ['getInt32', 4], uint: ['getUint32', 4], uint32: ['getUint32', 4], float: ['getFloat32', 4], float32: ['getFloat32', 4], double: ['getFloat64', 8], float64: ['getFloat64', 8] };
    const q = (...n) => V.c.findIndex((c) => n.includes(c.nome)), I = [q('x'), q('y'), q('z')], Nn = [q('nx', 'normal_x'), q('ny', 'normal_y'), q('nz', 'normal_z')], Cc = [q('red', 'r', 'diffuse_red'), q('green', 'g', 'diffuse_green'), q('blue', 'b', 'diffuse_blue')], S = [q('f_dc_0'), q('f_dc_1'), q('f_dc_2')]; if (I.some((k) => k < 0)) throw erro('Este .ply não tem as posições dos pontos.');
    const n = V.n, le = fmt !== 'binary_big_endian', pos = new Float32Array(n * 3), nor = Nn[0] >= 0 && S[0] < 0 ? new Float32Array(n * 3) : null, cor = Cc[0] >= 0 || S[0] >= 0 ? new Uint8Array(n * 3) : null; let faces = null;
    const poe = (i, g) => { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = g(I[k]); if (nor) nor[i * 3 + k] = g(Nn[k]); if (cor) { let c = S[0] >= 0 ? (.5 + .2820948 * g(S[k])) * 255 : g(Cc[k]); if (S[0] < 0 && /float|double/.test(V.c[Cc[k]].tipo)) c *= 255; cor[i * 3 + k] = Math.max(0, Math.min(255, c)); } } };
    if (fmt === 'ascii') {
      const t = (await arq.slice(ini).text()).split('\n'); for (let i = 0; i < n; i++) { const c = t[i].trim().split(/\s+/); poe(i, (k) => +c[k]); if (i % 80000 === 0) { aviso(i / n, 'Lendo os pontos'); await pausa(); } }
      if (el[1] && el[1].nome === 'face') { faces = []; for (let i = 0; i < el[1].n; i++) { const c = t[n + i].trim().split(/\s+/).map(Number); for (let k = 2; k < c[0]; k++) faces.push(c[1], c[k], c[k + 1]); } }
    } else {
      const d = new DataView(await arq.slice(ini).arrayBuffer()); let o = 0; const des = V.c.map((c) => { const r = o; o += T[c.tipo][1]; return r; }), passo = o, le1 = V.c.map((c) => T[c.tipo][0]); if (d.byteLength < passo * n) throw erro('O arquivo .ply está cortado. Exporte de novo.');
      for (let i = 0; i < n; i++) { const b = i * passo; poe(i, (k) => d[le1[k]](b + des[k], le)); if (i % 200000 === 0) { aviso(i / n, 'Lendo os pontos'); await pausa(); } }
      if (el[1] && el[1].nome === 'face' && el[1].c[0].lista) { faces = []; let b = passo * n; for (let i = 0; i < el[1].n && b < d.byteLength; i++) for (const c of el[1].c) { if (!c.lista) { b += T[c.tipo][1]; continue; } const [g, s] = T[c.lista[0]], [G, z] = T[c.lista[1]], m = d[g](b, le); b += s; if (/ind/.test(c.nome)) for (let k = 2; k < m; k++) faces.push(d[G](b, le), d[G](b + (k - 1) * z, le), d[G](b + k * z, le)); b += m * z; } }
    }
    let s = { pos, nor, cor }; if (faces && faces.length) s = espalha(s, faces);
    if (S[0] >= 0) { /* gaussian splat: os centros servem de pontos */ }
    // alguns aplicativos deixam o "para cima" em z em vez de y: o lugar é mais baixo do que largo
    const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity], m = s.pos.length; for (let i = 0; i < m; i += 3 * Math.max(1, Math.floor(m / 6e5))) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], s.pos[i + k]); b[k] = Math.max(b[k], s.pos[i + k]); } const e = b.map((x, k) => x - a[k]); if (e[1] > e[2] * 1.25 && e[2] > 1.7 && e[2] < 3.6) deita(s);
    s.tempo = new Float32Array(s.pos.length / 3); return s;
  }
  function deita(s) { for (const A of [s.pos, s.nor]) if (A) for (let i = 0; i < A.length; i += 3) { const y = A[i + 1]; A[i + 1] = A[i + 2]; A[i + 2] = -y; } }
  E.deita = deita;
  function espalha(s, F) {                       // malha de triângulos: espalha pontos por cima deles, na mesma densidade
    const P = s.pos, A = new Float64Array(F.length / 3); let tot = 0; for (let i = 0; i < A.length; i++) { const a = F[i * 3] * 3, b = F[i * 3 + 1] * 3, c = F[i * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; tot += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; A[i] = tot; }
    const n = Math.min(900000, Math.round(tot * 4500)), pos = new Float32Array(n * 3), cor = s.cor && new Uint8Array(n * 3), nor = s.nor && new Float32Array(n * 3), r = E.sorteio(5); let f = 0;
    for (let i = 0; i < n; i++) { const q = (i + r()) / n * tot; while (f < A.length - 1 && A[f] < q) f++; let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, a = F[f * 3] * 3, b = F[f * 3 + 1] * 3, c = F[f * 3 + 2] * 3; for (let k = 0; k < 3; k++) { pos[i * 3 + k] = P[a + k] * w + P[b + k] * u + P[c + k] * v; if (cor) cor[i * 3 + k] = s.cor[a + k] * w + s.cor[b + k] * u + s.cor[c + k] * v; if (nor) nor[i * 3 + k] = s.nor[a + k] * w + s.nor[b + k] * u + s.nor[c + k] * v; } }
    return { pos, cor, nor };
  }

  /* Recebe o que a pessoa escolheu (um .zip, um .ply ou os arquivos de uma pasta) */
  E.lerScan = async function (lista, aviso) {
    lista = [...lista]; aviso = aviso || (() => { }); if (!lista.length) throw erro('Nenhum arquivo escolhido.'); const um = lista[0], nome = um.name.toLowerCase();
    if (typeof DecompressionStream === 'undefined' && !nome.endsWith('.ply')) throw erro('Este navegador é antigo e não abre o .zip do scan. Atualize o iPhone ou use o Chrome no computador.');
    if (lista.length === 1 && nome.endsWith('.ply')) return ply(um, aviso);
    if (lista.length === 1 && nome.endsWith('.zip')) {
      const M = await lerZip(um), s = await stray(M, aviso); if (s) return s; const p = [...M.keys()].find((n) => /\.ply$/i.test(n)); if (p) return ply(await M.get(p)(), aviso); throw erro('Dentro deste .zip não tem uma gravação do Stray Scanner nem um arquivo .ply.');
    }
    if (lista.length > 1) { const M = new Map(lista.map((f) => [f.webkitRelativePath || f.name, async () => f])), s = await stray(M, aviso); if (s) return s; const p = lista.find((f) => /\.ply$/i.test(f.name)); if (p) return ply(p, aviso); }
    throw erro('Use o .zip do Stray Scanner ou um arquivo .ply.');
  };
})();
