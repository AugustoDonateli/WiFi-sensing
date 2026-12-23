/* As placas em grupo: lê as linhas que a placa do cabo manda (firmware/grupo) e conta como está cada fio.
 *
 *   WG_FIO,rodada,quem escuta,quem falou,rssi,escala,marca,amplitudes em base64 *CRC
 *   WG_BASE,ms,versão,canal,rodada,número,placas,fila cheia,usb cheia,escuta tudo,ruído *CRC
 *   WG_PLACA,número,endereço,ouvidas/s,sem ouvir a base/s,ligada há (s),reinício,escuta tudo *CRC
 *   WG_ESPERA,versão,canal,número,ouve a base,endereço *CRC      WG_AVISO,qual,valor *CRC
 *   WG_CANAL,canal *CRC      WG_VARREDURA,canal,quadros,ocupação,nota *CRC ... WG_VARREDURA,fim,melhor *CRC
 *
 * Um "fio" é o caminho entre duas placas. As duas pontas medem: se uma medida se perde, a outra vale.
 * Sem biblioteca nenhuma; funciona no navegador (window.Fios) e no Node (require).
 */
(function (raiz) {
  'use strict';
  const POR_S = 20, SUB = 52, B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const VALOR = new Uint8Array(128); for (let i = 0; i < 64; i++) VALOR[B64.charCodeAt(i)] = i;

  function crc(s) {
    let c = 0;
    for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) & 255; for (let b = 0; b < 8; b++) c = c & 128 ? ((c << 1) ^ 7) & 255 : (c << 1) & 255; }
    return c;
  }
  const fechar = (s) => `${s}*${crc(s).toString(16).toUpperCase().padStart(2, '0')}`;

  function ler(texto) {
    const s = String(texto).trim(), a = s.lastIndexOf('*');
    if (!s.startsWith('WG_') || a < 0 || s.length !== a + 3 || parseInt(s.slice(a + 1), 16) !== crc(s.slice(0, a))) return null;
    const c = s.slice(0, a).split(','), n = (i) => Number(c[i]);
    switch (c[0]) {
      case 'WG_FIO': {
        if (c.length !== 8 || c[7].length !== 70) return null;
        const b = new Uint8Array(SUB + 2);
        for (let i = 0, k = 0; i < 70; i += 4, k += 3) {
          const v = (VALOR[c[7].charCodeAt(i)] << 18) | (VALOR[c[7].charCodeAt(i + 1)] << 12) | ((i + 2 < 70 ? VALOR[c[7].charCodeAt(i + 2)] : 0) << 6) | (i + 3 < 70 ? VALOR[c[7].charCodeAt(i + 3)] : 0);
          b[k] = v >> 16; b[k + 1] = v >> 8; b[k + 2] = v;
        }
        const amp = new Float32Array(SUB); for (let i = 0; i < SUB; i++) amp[i] = b[i] * n(5) / 255;
        return { tipo: 'fio', rodada: n(1), escuta: n(2), fala: n(3), rssi: n(4), semPrimeira: !!(n(6) & 1), amp };
      }
      case 'WG_BASE': return { tipo: 'base', ms: n(1), versao: n(2), canal: n(3), rodada: n(4), num: n(5), placas: n(6), filaCheia: n(7), usbCheia: n(8), escutaTudo: n(9), ruido: n(10) };
      case 'WG_PLACA': return { tipo: 'placa', num: n(1), endereco: c[2], ouvidas: n(3), semBase: n(4), ligada: n(5), reinicio: n(6), escutaTudo: n(7) };
      case 'WG_ESPERA': return { tipo: 'espera', versao: n(1), canal: n(2), num: n(3), ouveBase: n(4) === 1, endereco: c[5] };
      case 'WG_AVISO': return { tipo: 'aviso', qual: c[1], valor: n(2) };
      case 'WG_CANAL': return { tipo: 'canal', canal: n(1) };
      case 'WG_VARREDURA': return c[1] === 'fim' ? { tipo: 'varredura-fim', melhor: n(2) } : { tipo: 'varredura', canal: n(1), quadros: n(2), ocupacao: n(3), nota: n(4) };
      default: return null;
    }
  }

  // O inverso de ler() para uma medida: só o exemplo da tela e os testes usam.
  function escreverFio(rodada, escuta, fala, rssi, amp) {
    let maior = 1; for (const v of amp) maior = Math.max(maior, v);
    const escala = Math.min(255, Math.ceil(maior)), b = Array.from(amp, (v) => Math.round(v * 255 / escala)); let t = '';
    for (let i = 0; i < SUB; i += 3) { const v = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0); t += B64[v >> 18] + B64[(v >> 12) & 63] + B64[(v >> 6) & 63] + B64[v & 63]; }
    return fechar(`WG_FIO,${rodada},${escuta},${fala},${rssi},${escala},0,${t.slice(0, 70)}`);
  }

  const nomeFio = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const ANEL = 1024, FOLGA = 3;   // uma medida pode chegar até algumas rodadas depois

  class Fio {
    constructor(a, b) {
      this.a = Math.min(a, b); this.b = Math.max(a, b); this.nome = nomeFio(a, b);
      this.rodadas = new Float64Array(ANEL).fill(-1); this.ultima = -1; this.rssi = null;
      this.lado = [[], []]; this.tremor = 0; this.calmo = null;
    }
    medida(m) {
      const i = m.rodada % ANEL, nova = this.rodadas[i] !== m.rodada; this.rodadas[i] = m.rodada; if (m.rodada > this.ultima) this.ultima = m.rodada;
      this.rssi = this.rssi === null ? m.rssi : this.rssi * .9 + m.rssi * .1;
      // O volume sobe e desce inteiro com o ganho automático da placa: cada medida vira a forma, sem o volume.
      let e = 0, k = 0; for (let j = 0; j < SUB; j++) if (j !== 26) { e += m.amp[j] ** 2; k++; }
      const r = Math.sqrt(e / k) || 1, f = new Float32Array(SUB); for (let j = 0; j < SUB; j++) f[j] = m.amp[j] / r;
      const l = this.lado[m.escuta === this.a ? 0 : 1]; l.push([m.rodada, f]);
      while (l.length && l[0][0] <= m.rodada - POR_S) l.shift();
      if (l.length >= 8) {
        let s = 0;
        for (let j = 0; j < SUB; j++) { if (j === 26) continue; let x = 0, x2 = 0; for (const [, v] of l) { x += v[j]; x2 += v[j] * v[j]; } x /= l.length; s += Math.sqrt(Math.max(0, x2 / l.length - x * x)); }
        s /= SUB - 1; this.tremor += (s - this.tremor) * .15; this.calmo = this.calmo === null ? s : s < this.calmo ? this.calmo + (s - this.calmo) * .05 : this.calmo + (s - this.calmo) * .0006;
      }
      return nova;
    }
    // Quantas rodadas chegaram entre de (inclusive) e ate (exclusive), no máximo as últimas 1.000.
    chegaram(de, ate) { let n = 0; for (let r = Math.max(0, de); r < ate; r++) if (this.rodadas[r % ANEL] === r) n++; return n; }
    porSegundo(rodada, seg = 5) { const ate = rodada - FOLGA, de = Math.max(0, ate - seg * POR_S); return ate > de ? this.chegaram(de, ate) * POR_S / (ate - de) : 0; }
    get mexe() { return this.calmo ? Math.max(0, this.tremor / Math.max(this.calmo, .004) - 1) : 0; }
  }

  class Grupo {
    constructor() { this.zerar(); }
    zerar() { this.fios = new Map(); this.placas = new Map(); this.base = null; this.rodada = 0; this.ruins = 0; this.reinicios = 0; this.desde = null; }
    linha(texto) {
      const m = ler(texto);
      if (!m) { if (String(texto).startsWith('WG_')) this.ruins++; return null; }
      if (m.tipo === 'fio') {
        if (m.escuta === m.fala) return null;
        if (m.rodada < this.rodada - 200 && this.rodada) { this.fios.clear(); this.rodada = 0; this.reinicios++; this.desde = null; }   // a placa do cabo reiniciou
        this.rodada = Math.max(this.rodada, m.rodada); if (this.desde === null) this.desde = m.rodada;
        const nome = nomeFio(m.escuta, m.fala); let f = this.fios.get(nome); if (!f) this.fios.set(nome, f = new Fio(m.escuta, m.fala)); f.medida(m);
      } else if (m.tipo === 'base') {
        if (m.rodada < this.rodada - 200) { this.fios.clear(); this.placas.clear(); this.reinicios++; this.desde = null; }
        this.base = m; this.rodada = Math.max(m.rodada < this.rodada - 200 ? 0 : this.rodada, m.rodada);
      } else if (m.tipo === 'placa') this.placas.set(m.num, m);
      return m;
    }
    // Todos os fios que deveriam existir com as placas do grupo, inclusive os que nunca chegaram.
    lista() {
      const n = [...this.placas.keys()].sort((a, b) => a - b), r = [];
      for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) { const nome = nomeFio(n[i], n[j]); r.push(this.fios.get(nome) || new Fio(n[i], n[j])); }
      return r;
    }
  }

  // A prova da etapa 2: todo fio com pelo menos 15 por segundo, em cada trecho de 10 s, durante 10 minutos.
  const PRECISA = 15, TRECHO = 10 * POR_S;
  class Prova {
    constructor(grupo, minutos = 10) { this.g = grupo; this.de = grupo.rodada; this.total = Math.round(minutos * 60 / 10); this.nomes = grupo.lista().map((f) => f.nome); this.reinicios = grupo.reinicios; this.trechos = []; this.fim = null; }
    // Chamar pelo menos uma vez a cada 20 s.
    passo() {
      if (this.fim) return this.fim;
      if (this.g.reinicios !== this.reinicios) return this.fim = { passou: false, porque: 'reiniciou' };
      while (this.trechos.length < this.total && this.g.rodada >= this.de + (this.trechos.length + 1) * TRECHO + FOLGA) {
        const a = this.de + this.trechos.length * TRECHO;
        this.trechos.push(this.nomes.map((n) => { const f = this.g.fios.get(n); return f ? f.chegaram(a, a + TRECHO) * POR_S / TRECHO : 0; }));
      }
      if (this.trechos.length < this.total) return null;
      const fios = this.nomes.map((nome, i) => { const v = this.trechos.map((t) => t[i]); return { nome, pior: Math.min(...v), media: v.reduce((x, y) => x + y, 0) / v.length, ruins: v.filter((x) => x < PRECISA).length }; });
      return this.fim = { passou: fios.length > 0 && fios.every((f) => f.pior >= PRECISA), porque: 'terminou', fios, minutos: this.total / 6 };
    }
    get parte() { return this.trechos.length / this.total; }
  }

  // Uma frase que diz o que está acontecendo e o que fazer.
  function frase(g) {
    if (!g.base) return 'Esperando a placa responder.';
    const n = g.placas.size;
    if (n < 2) return 'Só a placa do cabo apareceu. Ligue outra num carregador e espere uns 15 segundos.';
    const sumiu = [...g.placas.values()].filter((p) => !p.ouvidas && p.num !== g.base.num);
    if (sumiu.length) return sumiu.length === 1 ? `A placa ${sumiu[0].num} sumiu. Ela está ligada?` : `As placas ${sumiu.map((p) => p.num).join(' e ')} sumiram. Elas estão ligadas?`;
    if (g.desde === null || g.rodada - g.desde < 6 * POR_S) return 'Contando.';
    const ruins = g.lista().filter((f) => f.porSegundo(g.rodada) < PRECISA);
    if (!ruins.length) return n === 2 ? 'O fio está chegando bem.' : `Os ${g.lista().length} fios estão chegando bem.`;
    if (ruins.length > g.lista().length / 2) return 'Muitos fios estão falhando. Aperte "Procurar canal livre".';
    const conta = new Map(); for (const f of ruins) for (const p of [f.a, f.b]) conta.set(p, (conta.get(p) || 0) + 1);
    const [p, v] = [...conta].sort((x, y) => y[1] - x[1])[0];
    return ruins.length > 1 && v === ruins.length ? `Os fios da placa ${p} estão falhando. Mude ela de lugar ou vire a antena.` : `O fio ${ruins[0].a} e ${ruins[0].b} está falhando. Aproxime as duas ou tire o metal do caminho.`;
  }

  const api = { ler, crc, fechar, escreverFio, nomeFio, Fio, Grupo, Prova, frase, POR_S, SUB, PRECISA };
  raiz.Fios = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
