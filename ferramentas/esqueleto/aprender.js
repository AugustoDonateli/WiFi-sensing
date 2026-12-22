/* Esqueleto por Wi-Fi: do sinal ao esqueleto, sem nenhuma biblioteca.
 *
 * A câmera é a "professora": diz onde estão os braços enquanto as placas medem o Wi-Fi. O programa guarda
 * os pares (sinal, esqueleto) e aprende a adivinhar o esqueleto só pelo sinal (regressão de kernel).
 *
 * Para não se enganar sozinho:
 *   - a nota sai de uma gravação que não entrou no treino;
 *   - 0% quer dizer "igual a chutar sempre a pose média";
 *   - o mesmo treino é repetido com o sinal fora de hora ("controle"). Se o controle também acerta, a nota não vale.
 *
 * Funciona no navegador (window.WaveEsqueleto) e no Node (require).
 */
(function (raiz) {
  'use strict';

  const TAXA_HZ = 10;              // esqueletos por segundo usados no treino
  const FATIAS = [[0.25, 0], [0.5, 0.25], [1.0, 0.5]];   // pedaços do último segundo (começo, fim), em s atrás
  const GRUPOS = 8;                // o tremor entra resumido em 8 grupos de subportadoras
  const PCS = 40;
  const MAX_TREINO = 1200, MAX_ESCOLHA = 500;

  // Pontos do corpo, na numeração do MediaPipe Pose (esquerda e direita são as da pessoa).
  const PONTOS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
  const OSSOS = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];

  /* ---------- sinal ---------- */

  // Linha CSI_DATA (firmware oficial ou v2) → { mac, id, rssi, tPlaca (s), iq }. Usa só o bloco LLTF (64 pares).
  function lerPacote(texto) {
    texto = String(texto).trim();
    if (!texto.startsWith('CSI_DATA,')) return null;
    const a = texto.indexOf('"['), b = texto.lastIndexOf(']"');
    if (a < 0 || b < a) return null;
    const c = texto.slice(0, a).split(',');
    if (c.length !== 25) return null;
    const vals = texto.slice(a + 2, b).split(',').map(Number);
    if (vals.length !== Number(c[22]) || vals.length < 128 || vals.some(Number.isNaN)) return null;
    const iq = Int8Array.from(vals.slice(0, 128));
    if (Number(c[23])) iq.fill(0, 0, 4);
    return { mac: c[2], id: Number(c[1]), rssi: Number(c[3]), tPlaca: Number(c[18]) / 1e6, longo: vals.length > 128, iq };
  }

  // Leva o relógio da placa para o relógio da página. A USB só atrasa, nunca adianta: o menor atraso visto é o certo.
  class Relogio {
    constructor() { this.voltas = 0; this.ultimo = null; this.dif = null; }
    converter(tPlaca, tPagina) {
      if (this.ultimo !== null && tPlaca < this.ultimo - 2000) this.voltas += 4294.967296;      // contador de 32 bits deu a volta
      else if (this.ultimo !== null && tPlaca < this.ultimo - 1) { this.dif = null; this.voltas = 0; }   // a placa reiniciou
      this.ultimo = tPlaca;
      const d = tPagina - (tPlaca + this.voltas);
      this.dif = this.dif === null ? d : Math.min(d, this.dif + 2e-6);   // deixa subir bem devagar: os cristais não são iguais
      return tPlaca + this.voltas + this.dif;
    }
  }

  // Um pacote vira 64 amplitudes com o volume geral tirado (o ganho automático da placa muda o volume, e isso não é movimento).
  function amplitudes(iq) {
    const n = iq.length >> 1, r = new Float32Array(n + 1);
    let s = 0;
    for (let k = 0; k < n; k++) { const q = iq[2 * k] ** 2 + iq[2 * k + 1] ** 2; r[k] = Math.sqrt(q); s += q; }
    const rms = Math.sqrt(s / n);
    if (!(rms > 0)) return null;
    for (let k = 0; k < n; k++) r[k] /= rms;
    r[n] = Math.log(rms);
    return r;
  }

  function primeiroDepois(pacotes, t) {      // busca binária: primeiro índice com tempo > t
    let a = 0, b = pacotes.length;
    while (a < b) { const m = (a + b) >> 1; if (pacotes[m].t > t) b = m; else a = m + 1; }
    return a;
  }

  // Características de um enlace no instante t, só com o passado. null se faltou sinal.
  function deUmEnlace(pacotes, t) {
    const n = 64, saida = new Float32Array(n * FATIAS.length + GRUPOS + 2);
    let anterior = null;
    for (let f = FATIAS.length - 1; f >= 0; f--) {
      const i0 = primeiroDepois(pacotes, t - FATIAS[f][0]), i1 = primeiroDepois(pacotes, t - FATIAS[f][1]);
      if (i1 > i0) {
        const m = new Float32Array(n);
        for (let i = i0; i < i1; i++) for (let k = 0; k < n; k++) m[k] += pacotes[i].a[k];
        for (let k = 0; k < n; k++) m[k] /= i1 - i0;
        anterior = m;
      } else if (!anterior || f === 0) return null;
      saida.set(anterior, f * n);
    }
    const i0 = primeiroDepois(pacotes, t - 0.5), i1 = primeiroDepois(pacotes, t), q = i1 - i0;
    if (q < 3) return null;
    let o = n * FATIAS.length;
    for (let g = 0; g < GRUPOS; g++) {
      let soma = 0;
      for (let k = g * 8; k < g * 8 + 8; k++) {
        let m = 0, v = 0;
        for (let i = i0; i < i1; i++) m += pacotes[i].a[k];
        m /= q;
        for (let i = i0; i < i1; i++) v += (pacotes[i].a[k] - m) ** 2;
        soma += Math.sqrt(v / q);
      }
      saida[o++] = soma;
    }
    let vol = 0, rssi = 0;
    for (let i = i0; i < i1; i++) { vol += pacotes[i].a[n]; rssi += pacotes[i].rssi; }
    saida[o++] = vol / q; saida[o] = rssi / q;
    return saida;
  }

  // enlaces: { nome: [{ t, a, rssi }] }. nomes: a ordem usada no treino.
  function caracteristicas(enlaces, nomes, t) {
    const partes = [];
    for (const nome of nomes) {
      const p = enlaces[nome] && deUmEnlace(enlaces[nome], t);
      if (!p) return null;
      partes.push(p);
    }
    const x = new Float32Array(partes.length * partes[0].length);
    partes.forEach((p, i) => x.set(p, i * p.length));
    return x;
  }

  /* ---------- gravações → exemplos ---------- */

  // gravacao: { enlaces: { nome: [{ t, iq, rssi }] }, poses: [{ t, p: [x, y, visibilidade] × 13 }], proporcao }
  function exemplos(gravacao, nomes) {
    const enlaces = {};
    for (const nome of nomes) {
      enlaces[nome] = (gravacao.enlaces[nome] || [])
        .map((p) => ({ t: p.t, rssi: p.rssi, a: p.a || amplitudes(p.iq) })).filter((p) => p.a).sort((x, y) => x.t - y.t);
    }
    const lista = [];
    let ultimo = -1e9;
    for (const q of gravacao.poses) {
      if (q.t - ultimo < 1 / TAXA_HZ - 0.005) continue;
      const x = caracteristicas(enlaces, nomes, q.t);
      if (!x) continue;
      ultimo = q.t;
      lista.push({ t: q.t, x, p: q.p });
    }
    return lista;
  }

  // Só aprende os pontos que a câmera viu quase sempre (numa mesa, as pernas não aparecem).
  function pontosVistos(lista) {
    const vistos = [];
    for (let j = 0; j < PONTOS.length; j++) {
      const n = lista.reduce((s, e) => s + (e.p[j * 3 + 2] > 0.5 ? 1 : 0), 0);
      if (n >= 0.8 * lista.length) vistos.push(j);
    }
    return vistos;
  }
  function alvo(e, vistos) {
    const y = new Float64Array(vistos.length * 2);
    vistos.forEach((j, i) => { y[2 * i] = e.p[j * 3]; y[2 * i + 1] = e.p[j * 3 + 1]; });
    return y;
  }

  /* ---------- contas ---------- */

  const respiro = () => new Promise((ok) => setTimeout(ok, 0));   // deixa a tela se atualizar no meio da conta

  function sorteio(semente) {
    let s = semente >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // Média e escala de cada característica e as direções em que o sinal mais varia (componentes principais).
  async function prepararSinal(X) {
    const n = X.length, d = X[0].length;
    const media = new Float64Array(d), escala = new Float64Array(d);
    for (const x of X) for (let k = 0; k < d; k++) media[k] += x[k] / n;
    for (const x of X) for (let k = 0; k < d; k++) escala[k] += (x[k] - media[k]) ** 2 / n;
    for (let k = 0; k < d; k++) escala[k] = escala[k] > 1e-10 ? 1 / Math.sqrt(escala[k]) : 0;
    const Z = X.map((x) => { const z = new Float64Array(d); for (let k = 0; k < d; k++) z[k] = (x[k] - media[k]) * escala[k]; return z; });
    const m = Math.min(PCS, d, n - 1), ale = sorteio(7);
    const V = Array.from({ length: m }, () => Float64Array.from({ length: d }, () => ale() - 0.5));
    for (let volta = 0; volta < 7; volta++) {
      const S = V.map(() => new Float64Array(d));
      for (const z of Z) for (let c = 0; c < m; c++) {
        let s = 0; const v = V[c]; for (let k = 0; k < d; k++) s += z[k] * v[k];
        const r = S[c]; for (let k = 0; k < d; k++) r[k] += s * z[k];
      }
      for (let c = 0; c < m; c++) {            // ortogonaliza
        const a = S[c];
        for (let j = 0; j < c; j++) { let s = 0; for (let k = 0; k < d; k++) s += a[k] * V[j][k]; for (let k = 0; k < d; k++) a[k] -= s * V[j][k]; }
        let q = 0; for (let k = 0; k < d; k++) q += a[k] * a[k];
        q = q > 1e-20 ? 1 / Math.sqrt(q) : 0; for (let k = 0; k < d; k++) a[k] *= q;
        V[c] = a;
      }
      await respiro();
    }
    return { media, escala, V };
  }
  function projetar(prep, x) {
    const d = x.length, r = new Float64Array(prep.V.length);
    for (let k = 0; k < d; k++) { const z = (x[k] - prep.media[k]) * prep.escala[k]; if (z) for (let c = 0; c < r.length; c++) r[c] += z * prep.V[c][k]; }
    return r;
  }

  function dist2(a, b) { let s = 0; for (let k = 0; k < a.length; k++) { const d = a[k] - b[k]; s += d * d; } return s; }

  // Resolve (K + λI) A = Y por Cholesky. K simétrica, em linhas.
  function resolver(D, gama, lambda, Y) {
    const n = D.length, m = Y[0].length, L = Array.from({ length: n }, (_, i) => new Float64Array(i + 1));
    for (let i = 0; i < n; i++) {
      const Li = L[i];
      for (let j = 0; j <= i; j++) {
        const Lj = L[j];
        let s = Math.exp(-gama * D[i][j]) + (i === j ? lambda : 0);
        for (let k = 0; k < j; k++) s -= Li[k] * Lj[k];
        Li[j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / Lj[j];
      }
    }
    const A = Y.map((y) => Float64Array.from(y));
    for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) { const l = L[i][k]; for (let c = 0; c < m; c++) A[i][c] -= l * A[k][c]; } for (let c = 0; c < m; c++) A[i][c] /= L[i][i]; }
    for (let i = n - 1; i >= 0; i--) { for (let c = 0; c < m; c++) A[i][c] /= L[i][i]; for (let k = 0; k < i; k++) { const l = L[i][k]; for (let c = 0; c < m; c++) A[k][c] -= l * A[i][c]; } }
    return A;
  }
  const matrizDist = (P) => P.map((a, i) => { const r = new Float64Array(i + 1); for (let j = 0; j < i; j++) r[j] = dist2(a, P[j]); return r; });

  function espalhar(lista, max) {     // pega no máximo `max` exemplos, espalhados no tempo
    if (lista.length <= max) return lista;
    return Array.from({ length: max }, (_, i) => lista[Math.floor((i + 0.5) * lista.length / max)]);
  }
  function mediaDe(Y) { const m = new Float64Array(Y[0].length); for (const y of Y) for (let c = 0; c < m.length; c++) m[c] += y[c] / Y.length; return m; }

  function prever(modelo, z) {
    const y = Float64Array.from(modelo.mediaY);
    let perto = 0;
    for (let i = 0; i < modelo.centros.length; i++) {
      const k = Math.exp(-modelo.gama * dist2(z, modelo.centros[i]));
      if (k > perto) perto = k;
      if (k > 1e-6) { const a = modelo.pesos[i]; for (let c = 0; c < y.length; c++) y[c] += k * a[c]; }
    }
    return { y, perto };
  }

  function ajustar(P, Y, gama, lambda, D) {
    const mediaY = mediaDe(Y);
    const pesos = resolver(D || matrizDist(P), gama, lambda, Y.map((y) => y.map((v, c) => v - mediaY[c])));
    return { centros: P, pesos, mediaY, gama };
  }

  // Quanto do movimento foi explicado: 1 = perfeito, 0 = igual a chutar sempre a pose média, negativo = pior que o chute.
  function nota(modelo, P, Y) {
    let erro = 0, total = 0;
    P.forEach((z, i) => { const { y } = prever(modelo, z); for (let c = 0; c < y.length; c++) { erro += (y[c] - Y[i][c]) ** 2; total += (modelo.mediaY[c] - Y[i][c]) ** 2; } });
    return total > 0 ? 1 - erro / total : 0;
  }

  // Escolhe os dois botões do modelo só com o treino, em 4 blocos seguidos de tempo, com 1,5 s de folga entre eles.
  async function escolher(P, Y, tempos) {
    const usa = espalhar(P.map((p, i) => ({ p, y: Y[i], t: tempos[i] })), MAX_ESCOLHA);
    const d = []; const ale = sorteio(3);
    for (let i = 0; i < 400; i++) d.push(dist2(usa[Math.floor(ale() * usa.length)].p, usa[Math.floor(ale() * usa.length)].p));
    d.sort((a, b) => a - b);
    const tipica = d[200] || 1;
    let melhor = { nota: -Infinity, gama: 1 / tipica, lambda: 0.1 };
    const cortes = [0, 1, 2, 3].map((b) => {
      const i0 = Math.floor(b * usa.length / 4), i1 = Math.floor((b + 1) * usa.length / 4), t0 = usa[i0].t, t1 = usa[i1 - 1].t;
      const tr = usa.filter((e, i) => (i < i0 || i >= i1) && (e.t < t0 - 1.5 || e.t > t1 + 1.5)), te = usa.slice(i0, i1);
      return { tr, te, D: matrizDist(tr.map((e) => e.p)) };
    }).filter((c) => c.tr.length > 20 && c.te.length > 5);
    for (const g of [0.25, 0.7, 2]) for (const lambda of [0.02, 0.1, 0.5]) {
      let s = 0;
      for (const c of cortes) s += nota(ajustar(c.tr.map((e) => e.p), c.tr.map((e) => e.y), g / tipica, lambda, c.D), c.te.map((e) => e.p), c.te.map((e) => e.y)) / cortes.length;
      if (s > melhor.nota) melhor = { nota: s, gama: g / tipica, lambda };
      await respiro();
    }
    return melhor;
  }

  async function ajustarTudo(lista, vistos) {
    const usa = espalhar(lista, MAX_TREINO), X = usa.map((e) => e.x), Y = usa.map((e) => alvo(e, vistos));
    const prep = await prepararSinal(X);
    const P = X.map((x) => projetar(prep, x));
    const melhor = await escolher(P, Y, usa.map((e) => e.t));
    const m = ajustar(P, Y, melhor.gama, melhor.lambda);
    return Object.assign(m, { prep, vistos, notaTreino: melhor.nota });
  }

  const folgaDeTempo = (listas) => {        // junta gravações numa linha do tempo só, sem uma encostar na outra
    let base = 0; const r = [];
    for (const l of listas) { if (!l.length) continue; const t0 = l[0].t; for (const e of l) r.push({ t: e.t - t0 + base, x: e.x, p: e.p }); base = r[r.length - 1].t + 60; }
    return r;
  };

  /* Treina com todas as gravações menos a última e mede na última. Com uma gravação só, mede no último quarto dela.
   * Devolve { ok, modelo, nota, controle, treino, teste, vistos, nomes } ou { ok: false, motivo }. */
  async function treinar(gravacoes, avisar = () => {}) {
    const nomes = nomesComuns(gravacoes);
    if (!nomes.length) return { ok: false, motivo: 'As gravações não têm o mesmo par de placas.' };
    avisar('Juntando o sinal com o esqueleto');
    const listas = gravacoes.map((g) => exemplos(g, nomes)).filter((l) => l.length);
    let treino, teste;
    if (listas.length > 1) { treino = folgaDeTempo(listas.slice(0, -1)); teste = listas[listas.length - 1]; }
    else if (listas.length === 1) { const l = listas[0], c = Math.floor(l.length * 0.75), corte = l[c] ? l[c].t : 0; treino = l.filter((e) => e.t < corte - 1.5); teste = l.slice(c); }
    if (!treino || treino.length < 150 || teste.length < 40) return { ok: false, motivo: 'Ainda há pouco material. Grave pelo menos duas vezes, com o corpo aparecendo na câmera.' };
    const vistos = pontosVistos(treino);
    if (vistos.length < 4) return { ok: false, motivo: 'A câmera quase não viu o corpo. Afaste a câmera e melhore a luz.' };
    avisar('Aprendendo');
    await respiro();
    const modelo = await ajustarTudo(treino, vistos);
    const medir = (m, l) => nota(m, l.map((e) => projetar(m.prep, e.x)), l.map((e) => alvo(e, vistos)));
    const n = medir(modelo, teste);
    avisar('Conferindo com o sinal fora de hora');
    await respiro();
    const desloca = (l) => { const s = Math.floor(l.length * 0.43); return l.map((e, i) => ({ t: e.t, x: l[(i + s) % l.length].x, p: e.p })); };
    const controle = medir(await ajustarTudo(desloca(treino), vistos), desloca(teste));
    // O quanto um sinal costuma parecer com os do treino; abaixo disso, a tela diz que não reconhece o sinal.
    const perto = teste.map((e) => prever(modelo, projetar(modelo.prep, e.x)).perto).sort((a, b) => a - b);
    modelo.pertoMin = perto[Math.floor(perto.length * 0.05)] * 0.5;
    modelo.nomes = nomes;
    return { ok: true, modelo, nota: n, controle, treino: treino.length, teste: teste.length, vistos, nomes, separada: listas.length > 1 };
  }
  function nomesComuns(gravacoes) {
    if (!gravacoes.length) return [];
    return Object.keys(gravacoes[0].enlaces).filter((n) => gravacoes.every((g) => (g.enlaces[n] || []).length > 50)).sort();
  }

  // Em palavras: dá para confiar no resultado?
  function veredito(r) {
    const pct = Math.round(r.nota * 100);
    if (r.controle > 0.15 && r.controle > r.nota * 0.5) return { nivel: 'duvida', frase: 'O controle também acertou, então esta nota não vale. Grave de novo, com os movimentos em outra ordem.' };
    if (r.nota < 0.1) return { nivel: 'nao', frase: 'O Wi-Fi ainda não reconhece a pose: ficou perto do chute. Aproxime os braços da linha entre as placas e grave mais.' };
    if (r.nota < 0.4) return { nivel: 'pouco', frase: `Começou a aprender: explica ${pct}% do movimento. O esqueleto vai errar bastante.` };
    if (r.nota < 0.7) return { nivel: 'bom', frase: `Aprendeu: o Wi-Fi explica ${pct}% do movimento.` };
    return { nivel: 'otimo', frase: `Aprendeu muito bem: o Wi-Fi explica ${pct}% do movimento.` };
  }

  // Esqueleto de agora: { pontos: [x, y] × 13 (null onde não aprendeu), reconhece, atraso } ou null se faltou sinal.
  // Usa o instante da leitura mais nova, porque a USB pode entregar com atraso (até 0,5 s com o firmware antigo).
  function adivinhar(modelo, enlaces, agora) {
    let t = agora;
    for (const nome of modelo.nomes) { const f = enlaces[nome]; if (!f || !f.length) return null; t = Math.min(t, f[f.length - 1].t); }
    if (agora - t > 1) return null;
    const x = caracteristicas(enlaces, modelo.nomes, t);
    if (!x) return null;
    const { y, perto } = prever(modelo, projetar(modelo.prep, x));
    const pontos = PONTOS.map(() => null);
    modelo.vistos.forEach((j, i) => { pontos[j] = [y[2 * i], y[2 * i + 1]]; });
    return { pontos, reconhece: perto >= modelo.pertoMin, perto, atraso: agora - t };
  }

  const api = { PONTOS, OSSOS, TAXA_HZ, lerPacote, Relogio, amplitudes, exemplos, treinar, veredito, adivinhar, nomesComuns, sorteio };
  raiz.WaveEsqueleto = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
