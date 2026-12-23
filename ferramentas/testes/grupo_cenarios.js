// SIMULACAO: as placas de mentira de grupo_simulado.c passando por situacoes de verdade.
// Uso: node grupo_cenarios.js CAMINHO_DO_PROGRAMA [so este cenario]
'use strict';
const { spawnSync } = require('child_process'), path = require('path');
const F = require(path.join(__dirname, '..', '..', 'demo', 'escuro', 'fios.js'));
const PROG = process.argv[2], SO = process.argv[3], falhas = [], resumo = {};
const LIGA = ['0,0,liga', '1,1,tela'];

function roda(n, seg, perda, cheio, semente, ...eventos) {
  const r = spawnSync(PROG, [n, seg, perda, cheio, semente, ...eventos].map(String), { maxBuffer: 1 << 28, encoding: 'utf8' });
  if (r.status !== 0) throw new Error('o simulador falhou: ' + r.stderr);
  const linhas = [], fim = [], pe = {}; let geral = null;
  for (const l of r.stdout.split('\n')) {
    let m = /^(\d+) (\d+) (.*)$/.exec(l); if (m) { linhas.push({ t: m[1] / 1000, de: +m[2], texto: m[3] }); continue; }
    m = /^# placa (\d+) numero (\d+) canal (\d+) base (\d) led (\d)/.exec(l); if (m) { fim[+m[1]] = { num: +m[2], canal: +m[3], base: +m[4], led: +m[5] }; continue; }
    m = /^# enviados (\d+) batidas (\d+) no_ar ([\d.]+)/.exec(l); if (m) geral = { enviados: +m[1], batidas: +m[2], ar: +m[3] };
  }
  return { linhas, fim, geral };
}
// Le as linhas de uma tela e confere o rotulo de cada medida com o que foi escondido no CSI falso.
function tela(r, de, ate = Infinity, desde = 0) {
  const g = new F.Grupo(); let medidas = 0, trocadas = 0;
  const donos = {}; for (const [i, p] of r.fim.entries()) if (p) donos[p.num] = i;
  for (const l of r.linhas) {
    if (l.de !== de || l.t > ate || l.t < desde) continue;
    const m = g.linha(l.texto);
    if (m && m.tipo === 'fio') { medidas++; if (Math.round(m.amp[3]) - 20 !== m.rodada % 30 || Math.round(m.amp[30]) - 60 !== donos[m.fala]) trocadas++; }
  }
  return { g, medidas, trocadas, taxas: g.lista().map((f) => f.porSegundo(g.rodada, 10)) };
}
const cenarios = {
  tamanhos(ok) {
    for (const n of [2, 3, 5, 6, 8]) {
      const r = roda(n, 40, 0, 0, n, ...LIGA), t = tela(r, 1);
      ok(t.taxas.length === n * (n - 1) / 2, `${n} placas: ${t.taxas.length} fios`); ok(Math.min(...t.taxas) >= 19, `${n} placas: pior fio ${Math.min(...t.taxas)}`);
      ok(t.trocadas === 0 && t.g.ruins === 0, `${n} placas: ${t.trocadas} trocadas, ${t.g.ruins} ilegiveis`); ok(r.geral.batidas === 0, `${n} placas: ${r.geral.batidas} batidas`);
      ok(new Set(r.fim.filter(Boolean).map((p) => p.num)).size === n, `${n} placas: numeros repetidos`); ok(r.fim.filter(Boolean).every((p) => p.led), `${n} placas: LED apagado`);
      resumo[`${n} placas`] = { piorFio: +Math.min(...t.taxas).toFixed(1), ar: r.geral.ar };
    }
  },
  prova(ok) {   // a prova da etapa 2 inteira, com 1 em cada 10 pacotes perdido
    const r = roda(5, 640, .1, .2, 3, ...LIGA), g = new F.Grupo(); let p = null, fim = null, t0 = null;
    for (const l of r.linhas) { g.linha(l.texto); if (!p && l.t > 20) { p = new F.Prova(g); t0 = l.t; } if (p && !fim) { fim = p.passo(); if (fim) resumo.prova = { segundos: Math.round(l.t - t0), pior: Math.min(...fim.fios.map((f) => f.pior)) }; } }
    ok(fim && fim.passou && fim.fios.length === 10, `prova: ${JSON.stringify(fim)}`); ok(resumo.prova && Math.abs(resumo.prova.segundos - 600) < 3, `prova durou ${JSON.stringify(resumo.prova)}`);
    const r2 = roda(3, 700, 0, 0, 4, ...LIGA, '300,3,desliga', '330,3,liga'), g2 = new F.Grupo(); let p2 = null, f2 = null;
    for (const l of r2.linhas) { g2.linha(l.texto); if (!p2 && l.t > 20) p2 = new F.Prova(g2); if (p2 && !f2) f2 = p2.passo(); }
    const caiu = r2.fim[3].num; ok(f2 && !f2.passou && f2.fios.every((f) => (f.nome.includes(caiu) ? f.pior === 0 : f.pior >= 19)), `prova com placa caindo (${caiu}): ${JSON.stringify(f2)}`);
  },
  perdas(ok) {
    for (const perda of [.1, .2, .3, .4]) {
      const r = roda(5, 60, perda, .3, 11, ...LIGA), t = tela(r, 1); resumo[`perdendo ${perda * 100}%`] = { piorFio: +Math.min(...t.taxas).toFixed(1), ar: r.geral.ar };
      ok(t.trocadas === 0 && t.g.ruins === 0, `perda ${perda}: ${t.trocadas} trocadas`); ok(perda > .2 || Math.min(...t.taxas) >= 13, `perda ${perda}: ${Math.min(...t.taxas)}`);
    }
  },
  numeros(ok) {   // o numero de cada placa nao pode mudar: a posicao aprendida depende dele
    const antes = roda(5, 15, .1, .2, 21, ...LIGA).fim.slice(1).map((p) => p.num);
    for (const [nome, ...ev] of [['base caiu', '15,1,desliga', '18,1,liga', '19,1,tela'], ['faltou luz', '15,0,desliga', '20,0,liga', '21,1,tela'], ['uma caiu', '15,4,desliga', '25,4,liga'],
      ['cabo mudou', '15,1,fecha', '15,1,desliga', '16,1,liga', '15,3,desliga', '16,3,liga', '17,3,tela'], ['tela fechou', '15,1,fecha', '30,1,tela']]) {
      const r = roda(5, 60, .1, .2, 21, ...LIGA, ...ev), n = r.fim.slice(1).map((p) => p.num); ok(n.join() === antes.join(), `${nome}: ${antes} virou ${n}`);
      const de = nome === 'cabo mudou' ? 3 : 1, t = tela(r, de, Infinity, 31); ok(t.taxas.length === 10 && Math.min(...t.taxas) >= 15, `${nome}: ${t.taxas}`); ok(r.fim.slice(1).filter((p) => p.base).length === 1, `${nome}: bases`);
    }
    const iguais = roda(5, 25, .1, .2, 22, '0,0,numero=1', ...LIGA); ok(new Set(iguais.fim.slice(1).map((p) => p.num)).size === 5, 'todas queriam ser a 1');
    const nove = roda(9, 25, 0, 0, 23, ...LIGA); ok(nove.fim.slice(1).filter((p) => p.num).length === 8, 'nove placas'); ok(nove.linhas.some((l) => /WG_AVISO,cheio/.test(l.texto)), 'nove placas: aviso');
  },
  canais(ok) {
    for (const perda of [0, .3]) { const r = roda(5, 40, perda, .2, 31, ...LIGA, '20,1,cmd=canal 6'); ok(r.fim.slice(1).every((p) => p.canal === 6), `troca com perda ${perda}: ${r.fim.slice(1).map((p) => p.canal)}`); const t = tela(r, 1, Infinity, 26); ok(Math.min(...t.taxas) >= (perda ? 9 : 19), `depois da troca: ${t.taxas}`); }
    const perdida = roda(3, 30, 0, 0, 32, '0,1,liga', '0,2,liga', '0,3,liga=3', '1,1,tela'); ok(perdida.fim.slice(1).every((p) => p.canal === 11 && p.num), `placa em outro canal: ${JSON.stringify(perdida.fim)}`);
    ok(tela(perdida, 1, 14, 0).taxas.length === 3, 'placa em outro canal: demorou mais de 14 s');
    const ruim = roda(2, 20, 0, 0, 33, ...LIGA, '5,1,cmd=canal 99', '5,2,cmd=canal 6'); ok(ruim.fim.slice(1).every((p) => p.canal === 11), 'canal invalido'); ok(ruim.linhas.some((l) => /canal_invalido,99/.test(l.texto)), 'aviso de canal invalido');
  },
  duas_telas(ok) {
    const r = roda(4, 60, 0, 0, 41, '0,0,liga', '1,1,tela', '1,2,tela'); ok(r.fim.slice(1).filter((p) => p.base).length === 1, 'duas telas: ' + JSON.stringify(r.fim)); ok(new Set(r.fim.slice(1).map((p) => p.num)).size === 4, 'duas telas: numeros');
    const f = roda(3, 40, 0, 0, 42, ...LIGA, '15,1,fecha'); ok(f.fim.slice(1).every((p) => !p.base), 'a base continua sem tela');
    const s = roda(3, 40, 0, 0, 43, ...LIGA, '20,3,desliga'), t = tela(s, 1); ok(/A placa 3 sumiu/.test(F.frase(t.g)) || /A placa \d sumiu/.test(F.frase(t.g)), 'frase: ' + F.frase(t.g));
  },
  leitor(ok) {
    const amp = Float32Array.from({ length: 52 }, (_, i) => 5 + i), s = F.escreverFio(77, 2, 5, -48, amp), m = F.ler(s);
    ok(m && m.rodada === 77 && m.escuta === 2 && m.fala === 5 && m.rssi === -48 && m.amp.every((v, i) => Math.abs(v - amp[i]) < .13), 'ida e volta: ' + s);
    let passou = 0; for (let i = 0; i < s.length; i++) for (const c of 'A0,') if (s[i] !== c && F.ler(s.slice(0, i) + c + s.slice(i + 1))) passou++; ok(passou === 0, `${passou} linhas estragadas passaram`);
    for (const x of ['', 'WG_', 'WG_FIO,1*00', 'CSI_DATA,1', s.slice(0, 60), s.slice(0, 50) + s]) ok(F.ler(x) === null, 'aceitou: ' + x);
  },
};
for (const [nome, f] of Object.entries(cenarios)) if (!SO || SO === nome) f((certo, texto) => { if (!certo) falhas.push(`${nome}: ${texto}`); });
console.log(JSON.stringify({ resumo, falhas })); process.exitCode = falhas.length ? 1 : 0;
