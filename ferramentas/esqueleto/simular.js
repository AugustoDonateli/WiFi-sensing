/* Sinal INVENTADO para testar o programa sem placas. Nada daqui é medida.
 *
 * Cada pedaço do corpo devolve um pouco da onda; a soma de todos os caminhos, em 52 frequências, vira um CSI de
 * mentira, com ruído, ganho automático e números inteiros, como na placa. Serve para conferir se o programa aprende
 * quando há o que aprender. Não diz quanto as placas de verdade vão acertar.
 */
(function (raiz) {
  'use strict';
  const C = 299792458, PASSO = 312500;
  const ossos = [[0, 1], [0, 2], [1, 2], [1, 3], [3, 5], [2, 4], [4, 6], [1, 7], [2, 8], [7, 8], [7, 9], [9, 11], [8, 10], [10, 12]];

  // pontos: 13 × [x, y] em metros (x para a direita da imagem, y para baixo). placas: { a: [x, y, z], b: [x, y, z] }
  function csi(pontos, a, b, ecos, ale, prof = 0.25, f0 = 2.462e9) {
    const re = new Float64Array(64), im = new Float64Array(64);
    const caminho = (d, g) => { for (let k = 0; k < 64; k++) { const s = k < 32 ? k : k - 64; if (s === 0 || Math.abs(s) > 26) continue; const f = -2 * Math.PI * (f0 + s * PASSO) * d / C; re[k] += g * Math.cos(f); im[k] += g * Math.sin(f); } };
    const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    const direto = dist(a, b);
    caminho(direto, 1 / direto);
    for (const e of ecos) caminho(e.d, e.g);
    for (const [i, j] of ossos) {
      const p = pontos[i], q = pontos[j];
      if (!p || !q) continue;
      const passos = 5, peso = (i === 1 && j === 2) || i >= 7 ? 0.05 : 0.035;
      for (let s = 0; s < passos; s++) {
        const u = (s + 0.5) / passos, c = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, prof];
        const d1 = dist(a, c), d2 = dist(c, b);
        caminho(d1 + d2, peso / Math.max(0.15, d1 * d2));
      }
    }
    const gauss = () => Math.sqrt(-2 * Math.log(1 - ale())) * Math.cos(2 * Math.PI * ale());
    const ganho = 22 * (1 + 0.12 * gauss()), fase = ale() * 2 * Math.PI, cs = Math.cos(fase), sn = Math.sin(fase);
    const iq = new Int8Array(128);
    for (let k = 0; k < 64; k++) {
      if (!re[k] && !im[k]) continue;
      const r = re[k] + 0.03 * gauss(), m = im[k] + 0.03 * gauss();
      iq[2 * k] = Math.max(-127, Math.min(127, Math.round(ganho * (r * sn + m * cs))));
      iq[2 * k + 1] = Math.max(-127, Math.min(127, Math.round(ganho * (r * cs - m * sn))));
    }
    return iq;
  }
  function ecosDaSala(ale, n = 4) { return Array.from({ length: n }, () => ({ d: 3 + 5 * ale(), g: 0.08 + 0.17 * ale() })); }

  const api = { csi, ecosDaSala };
  raiz.WaveSimular = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
