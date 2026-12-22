/* Testa a leitura do scan do iPhone SEM iPhone: fabrica uma gravação no formato do Stray Scanner (docs/format.md do
   aplicativo) a partir da casa de exemplo, lê de volta e confere se cada ponto caiu onde devia. Rodar: node escuro_scan.js */
'use strict';
const zlib = require('zlib'), fs = require('fs'), path = require('path'), assert = require('assert');
global.window = {}; const pasta = path.join(__dirname, '..', '..', 'demo', 'escuro'); for (const f of ['casa', 'nuvem', 'iphone', 'luz', 'pessoa']) require(path.join(pasta, f + '.js')); const E = window.Escuro;

const T = new Int32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; }), crc = (b) => { let c = -1; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const u32 = (n, le) => { const b = Buffer.alloc(4); le ? b.writeUInt32LE(n >>> 0) : b.writeUInt32BE(n >>> 0); return b; }, u16 = (n) => { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b; };
function png(w, h, bits, v) {                    // usa os cinco filtros do PNG, um por linha, porque o aplicativo também mistura
  const bp = bits / 8, L = w * bp, bruto = Buffer.alloc(h * L), out = Buffer.alloc(h * (L + 1)); for (let i = 0; i < w * h; i++) bp === 2 ? bruto.writeUInt16BE(v[i], i * 2) : bruto[i] = v[i];
  for (let y = 0; y < h; y++) { const f = y % 5; out[y * (L + 1)] = f; for (let x = 0; x < L; x++) { const o = y * L + x, a = x >= bp ? bruto[o - bp] : 0, b = y ? bruto[o - L] : 0, c = y && x >= bp ? bruto[o - L - bp] : 0, p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c), pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; out[y * (L + 1) + 1 + x] = bruto[o] - [0, a, b, (a + b) >> 1, pr][f]; } }
  const ped = (t, d) => { const q = Buffer.concat([Buffer.from(t), d]); return Buffer.concat([u32(d.length), q, u32(crc(q))]); }; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ped('IHDR', Buffer.concat([u32(w), u32(h), Buffer.from([bits, 0, 0, 0, 0])])), ped('IDAT', zlib.deflateSync(out)), ped('IEND', Buffer.alloc(0))]);
}
function zip(M) { const A = [], C = []; let o = 0; for (const [n, d] of M) { const nome = Buffer.from(n), def = n.endsWith('.png') ? 0 : 8, c = def ? zlib.deflateRawSync(d) : d, m = Buffer.concat([u16(20), u16(0), u16(def), u32(0), u32(crc(d), 1), u32(c.length, 1), u32(d.length, 1), u16(nome.length), u16(0)]); A.push(Buffer.from('PK\x03\x04'), m, nome, c); C.push(Buffer.concat([Buffer.from('PK\x01\x02'), u16(20), m, u16(0), u16(0), u16(0), u32(0), u32(o, 1), nome])); o += 30 + nome.length + c.length; } const c = Buffer.concat(C); return Buffer.concat([...A, c, Buffer.from('PK\x05\x06'), u16(0), u16(0), u16(C.length), u16(C.length), u32(c.length, 1), u32(o, 1), u16(0)]); }

const GIRO = 23 * Math.PI / 180, ORIG = [1.7, 1.38, 2.2], cg = Math.cos(GIRO), sg = Math.sin(GIRO);
const praFora = (p) => { const x = p[0] - ORIG[0], z = p[2] - ORIG[2]; return [cg * x + sg * z, p[1] - ORIG[1], -sg * x + cg * z]; }, praCasa = (p) => [cg * p[0] - sg * p[2] + ORIG[0], p[1] + ORIG[1], sg * p[0] + cg * p[2] + ORIG[2]];
function quat(R) { const [a, b, c, d, e, f, g, h, i] = R, t = a + e + i; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(h - f) / s, (c - g) / s, (d - b) / s, s / 4]; } else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; q = [s / 4, (b + d) / s, (c + g) / s, (h - f) / s]; } else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; q = [(b + d) / s, s / 4, (f + h) / s, (c - g) / s]; } else { const s = Math.sqrt(1 + i - a - e) * 2; q = [(c + g) / s, (f + h) / s, s / 4, (d - b) / s]; } return q; }
function gravacao(quadros) {                     // a sessão do ARKit começa em qualquer lugar e virada para qualquer lado
  const G = E.casa.moveis(), W = 256, H = 192, fx = 1420, cx = 957.3, cy = 723.8, k = W / 1920, M = [], lin = ['timestamp, frame, x, y, z, qx, qy, qz, qw, fx, fy, cx, cy, distortion_center_x, distortion_center_y'];
  for (let q = 0; q < quadros; q++) {
    const P = E.casa.pose(q / (quadros - 1)), X = P.r.map((v) => -v), Y = P.u.map((v) => -v), Z = P.f, D = new Uint16Array(W * H), C = new Uint8Array(W * H).fill(2);
    for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) { const a = (u + .5 - cx * k) / (fx * k), b = (v + .5 - cy * k) / (fx * k), d = [0, 1, 2].map((i) => X[i] * a + Y[i] * b + Z[i]), m = Math.hypot(...d); if (E.casa.raio(G, ...P.o, d[0] / m, d[1] / m, d[2] / m, 6)) D[v * W + u] = Math.round(E.casa.hit.t / m * 1000); else C[v * W + u] = 0; }
    const gira = (p) => [cg * p[0] + sg * p[2], p[1], -sg * p[0] + cg * p[2]], x = gira(X), y = gira(Y), z = gira(Z), Q = quat([x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]), o = praFora(P.o), n = String(q).padStart(6, '0');
    lin.push([81234.5 + q * .5, n, ...o, ...Q, fx, fx, cx, cy, '', ''].join(', ')); M.push([`a1b2c3d4/depth/${n}.png`, png(W, H, 16, D)], [`a1b2c3d4/confidence/${n}.png`, png(W, H, 8, C)]);
  }
  M.push(['a1b2c3d4/odometry.csv', Buffer.from(lin.join('\n') + '\n')], ['a1b2c3d4/camera_matrix.csv', Buffer.from(`${fx}, 0, ${cx}\n0, ${fx}, ${cy}\n0, 0, 1`)]); return M;
}
const arq = (b, nome) => Object.assign(new Blob([b]), { name: nome });

(async () => {
  const quadros = +(process.argv[2] || 60), z = zip(gravacao(quadros)); if (process.argv[3]) fs.writeFileSync(process.argv[3], z);
  const s = await E.lerScan([arq(z, 'scan.zip')]), G = E.casa.moveis(), n = s.tempo.length, er = []; assert(n > quadros * 5000, 'poucos pontos: ' + n); assert(Math.abs(s.segundos - (quadros - 1) * .5) < 1e-6);
  for (let i = 0; i < n; i += Math.floor(n / 6000)) { const p = praCasa([...s.pos.subarray(i * 3, i * 3 + 3)]), c = s.caminho.find((q) => q.t === s.tempo[i]), o = praCasa([c.x, c.y, c.z]), d = p.map((v, k) => v - o[k]), m = Math.hypot(...d); E.casa.raio(G, ...o, ...d.map((v) => v / m), 9); er.push(Math.abs(E.casa.hit.t - m)); }
  er.sort((a, b) => a - b); console.log(`stray: ${n} pontos; erro mediano ${(er[er.length >> 1] * 1000).toFixed(2)} mm; 99% abaixo de ${(er[Math.floor(er.length * .99)] * 1000).toFixed(1)} mm`); assert(er[er.length >> 1] < .002 && er[Math.floor(er.length * .99)] < .03);
  const N = await E.prepara(s, { max: 200000 }), t = [N.max[0] - N.min[0], N.max[2] - N.min[2]].sort((a, b) => b - a); console.log(`preparado: ${N.n} pontos, ${t.map((v) => v.toFixed(2)).join(' x ')} m, pé-direito ${N.alt.toFixed(2)} m, chão livre ${N.mapa.area.toFixed(1)} m2`);
  assert(Math.abs(t[0] - 7.04) < .15 && Math.abs(t[1] - 4.1) < .2, 'tamanho errado (paredes tortas?)'); assert(Math.abs(N.alt - 2.6) < .06); assert(N.mapa.area > 5 && N.mapa.area < 16);
  const P = new E.Passeio(N.mapa, 5), v = new Set(); P.erro = 0; for (let i = 0; i < 3000; i++) { P.passo(.1); v.add(P.x > (N.min[0] + N.max[0]) / 2); const X = Math.floor((P.x - N.mapa.x0) / N.mapa.cel), Z = Math.floor((P.z - N.mapa.z0) / N.mapa.cel); assert(!N.mapa.cheio[X + Z * N.mapa.nx], 'a pessoa entrou num móvel'); } assert.strictEqual(v.size, 2, 'a pessoa não passou pela porta');
  const L = new E.Luz(N); L.acende(P.x, P.z, 1); assert(L.vol.some((x) => x > .3));

  // .ply binário com cor e "para cima" em z, como alguns aplicativos exportam
  const ex = await E.casa.escaneia(40000), m = ex.tempo.length, cab = Buffer.from(`ply\nformat binary_little_endian 1.0\ncomment teste\nelement vertex ${m}\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nend_header\n`), b = Buffer.alloc(m * 15); for (let i = 0; i < m; i++) { b.writeFloatLE(ex.pos[i * 3], i * 15); b.writeFloatLE(-ex.pos[i * 3 + 2], i * 15 + 4); b.writeFloatLE(ex.pos[i * 3 + 1], i * 15 + 8); for (let k = 0; k < 3; k++) b[i * 15 + 12 + k] = ex.cor[i * 3 + k]; }
  const p = await E.lerScan([arq(Buffer.concat([cab, b]), 'Quarto.PLY')]); assert.strictEqual(p.tempo.length, m); for (let i = 0; i < m * 3; i += 997) { assert(Math.abs(p.pos[i] - ex.pos[i]) < 1e-5); assert.strictEqual(p.cor[i], ex.cor[i]); } console.log('ply binário: ok');
  // .ply em texto, com triângulos: um cômodo de 4 x 3 x 2,5 m
  const V = []; for (const y of [0, 2.5]) for (const zz of [0, 3]) for (const x of [0, 4]) V.push(`${x} ${y} ${zz} 200 100 50`); const F = ['4 0 1 3 2', '4 4 5 7 6', '4 0 1 5 4', '4 2 3 7 6', '3 0 2 6', '3 0 6 4', '4 1 3 7 5'], tx = `ply\nformat ascii 1.0\nelement vertex 8\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nelement face ${F.length}\nproperty list uchar int vertex_indices\nend_header\n${V.join('\n')}\n${F.join('\n')}\n`;
  const q = await E.lerScan([arq(tx, 'malha.ply')]), a = await E.prepara(q, { max: 90000 }); assert(Math.abs(a.alt - 2.5) < .05 && a.cor[0] === 200 && a.cor[2] === 50); console.log(`ply de triângulos: ok, chão livre ${a.mapa.area.toFixed(1)} m2`); assert(a.mapa.area > 7);
  for (const [conteudo, nome] of [['nada', 'x.zip'], ['nada', 'x.ply'], ['nada', 'foto.jpg'], [zip([['leia.txt', Buffer.from('oi')]]), 'vazio.zip'], [zip([['a/odometry.csv', Buffer.from('timestamp, frame, x, y, z, qx, qy, qz, qw\n1, 000000, 0,0,0,0,0,0,1')], ['a/camera_matrix.csv', Buffer.from('1,0,1\n0,1,1\n0,0,1')]]), 'curto.zip']]) await assert.rejects(E.lerScan([arq(conteudo, nome)]), (e) => e.paraMostrar === true, nome); console.log('arquivos errados: mensagem clara');
})().catch((e) => { console.error(e); process.exit(1); });
