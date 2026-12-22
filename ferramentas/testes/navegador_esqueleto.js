/* Testa a tela do esqueleto (ferramentas/esqueleto) no Chromium, do começo ao fim, sem placa, câmera nem internet.
 *
 * O corpo é um boneco de movimento conhecido: a câmera de mentira diz onde ele está e a Placa B de mentira manda
 * o CSI inventado (simular.js) desse mesmo corpo. Então aqui HÁ o que aprender, e a nota precisa sair bem acima de zero.
 * Com "surdo", a placa manda o sinal de outro corpo: a nota precisa sair perto de zero e a tela precisa dizer isso.
 *   node ferramentas/testes/navegador_esqueleto.js [surdo]
 */
const path = require('path');
const fs = require('fs');
const os = require('os');
const { chromium } = require('playwright');

const RAIZ = path.resolve(__dirname, '..', '..');
const PAGINA = 'file://' + path.join(RAIZ, 'ferramentas', 'esqueleto', 'esqueleto-ao-vivo.html');
const SURDO = process.argv[2] === 'surdo';

// Boneco: ombros parados, braços indo de um alvo sorteado a outro. Devolve 13 pontos em metros.
function corpo(semente) {
  const alvos = [0, 45, 90, 135, 175], trechos = [];
  let s = semente;
  const ale = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const em = (i) => { while (trechos.length <= i) trechos.push([alvos[Math.floor(ale() * 5)], alvos[Math.floor(ale() * 5)]]); return trechos[i]; };
  return (t) => {
    const i = Math.floor(t / 1.6), u = Math.min(1, (t - i * 1.6) / 0.7), f = u * u * (3 - 2 * u), de = em(i), ate = em(i + 1);
    const braco = (o, l, g) => { const r = g * Math.PI / 180, dx = l * Math.sin(r), dy = Math.cos(r); return [[o[0] + 0.3 * dx, o[1] + 0.3 * dy], [o[0] + 0.57 * dx, o[1] + 0.57 * dy]]; };
    const e = [0.2, 0.55], d = [-0.2, 0.55];
    const [ce, pe] = braco(e, 1, de[0] + (ate[0] - de[0]) * f), [cd, pd] = braco(d, -1, de[1] + (ate[1] - de[1]) * f);
    return [[0, 0.3], e, d, ce, cd, pe, pd, [0.13, 1.05], [-0.13, 1.05], [0.14, 1.5], [-0.14, 1.5], [0.14, 1.9], [-0.14, 1.9]];
  };
}

function falsos({ fonte, surdo }) {
  /* eslint-disable no-undef */
  const criar = new Function(`return ${fonte}`)();
  window.__corpo = criar(11);
  const doSinal = surdo ? criar(77) : window.__corpo;
  // câmera: um quadro em branco; quem diz a pose é o módulo de mentira do MediaPipe
  navigator.mediaDevices.getUserMedia = async () => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 360;
    const x = c.getContext('2d'); let n = 0;
    setInterval(() => { x.fillStyle = n++ % 2 ? '#222' : '#232323'; x.fillRect(0, 0, 640, 360); }, 50);
    return c.captureStream(20);
  };
  let ctl = null, prox = 0, seq = 0, ale = null, ecos = null;
  const enc = new TextEncoder();
  Object.defineProperty(navigator, 'serial', { configurable: true, value: { requestPort: async () => ({ async open() {}, async close() {}, readable: new ReadableStream({ start(c) { ctl = c; } }) }) } });
  setInterval(() => {
    if (!ctl) return;
    ale = ale || WaveEsqueleto.sorteio(5); ecos = ecos || WaveSimular.ecosDaSala(ale);
    const ag = performance.now(); if (!prox || ag - prox > 1500) prox = ag;
    let texto = 'WS_INFO,linha que não é CSI\n';
    while (prox < ag) {
      prox += 14; seq++;
      const iq = WaveSimular.csi(doSinal(prox / 1000), [-1, 1.1, 0], [1, 0.8, 0], ecos, ale);
      const us = Math.round(prox * 1000 + 4285000000) % 4294967296;   // o contador da placa dá a volta no meio do teste
      texto += `CSI_DATA,${seq},1a:00:00:00:00:00,-60,11,1,0,0,1,1,0,0,0,0,-95,0,11,0,${us},0,47,1,128,1,"[${Array.from(iq).join(',')}]"\n`;
    }
    ctl.enqueue(enc.encode(texto));
  }, 30);
}

const MEDIAPIPE = `
export const FilesetResolver = { forVisionTasks: async () => ({}) };
export const PoseLandmarker = { createFromOptions: async () => ({ detectForVideo(video) {
  const p = window.__corpo(performance.now() / 1000), l = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 0 }));
  [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach((n, i) => { l[n] = { x: p[i][0] / 2.2 / (16 / 9) + 0.5, y: p[i][1] / 2.2, z: 0, visibility: 1 }; });
  return { landmarks: [l], worldLandmarks: [l] };
} }) };`;

async function main() {
  const falhas = []; let total = 0;
  const confere = (ok, nome) => { total++; if (!ok) falhas.push(nome); };
  const navegador = await chromium.launch();
  const pg = await navegador.newPage({ viewport: { width: 1366, height: 768 } });
  const erros = [];
  pg.on('pageerror', (e) => erros.push(String(e)));
  await pg.route('https://cdn.jsdelivr.net/**', (r) => r.fulfill({ body: MEDIAPIPE, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
  await pg.addInitScript(falsos, { fonte: corpo.toString(), surdo: SURDO });
  await pg.goto(PAGINA + '?duracao=18');
  const clica = (t) => pg.click(`#botoes button:text-is("${t}")`);
  const foto = (n) => process.env.CAPTURA ? pg.screenshot({ path: path.join(process.env.CAPTURA, `${n}${SURDO ? '-surdo' : ''}.png`) }) : null;

  await clica('Conectar a placa');
  await clica('Ligar a câmera');
  await pg.waitForFunction(() => window.__app.camera && window.__app.pose, null, { timeout: 15000 });
  for (let i = 0; i < 3; i++) {
    await clica(i ? 'Gravar outra' : 'Gravar');
    if (!i) { await pg.waitForTimeout(4000); confere(await pg.isVisible('#ordem-texto'), 'a ordem aparece durante a gravação'); await foto('gravando'); }
    await pg.waitForFunction(() => !window.__app.gravando, null, { timeout: 30000 });
  }
  const n = await pg.evaluate(() => window.__app.gravacoes.length);
  confere(n === 3, `3 gravações guardadas (${n}: ${await pg.evaluate(() => window.__app.aviso)})`);
  const relogio = await pg.evaluate(() => { const l = Object.values(window.__app.gravacoes[2].enlaces)[0], d = l.slice(1).map((p, i) => p.t - l[i].t); return { min: Math.min(...d), max: Math.max(...d) }; });
  confere(relogio.min > 0 && relogio.max < 0.1, `tempos do sinal em ordem, mesmo com a volta do contador (${JSON.stringify(relogio)})`);

  await clica('Treinar');
  await pg.waitForFunction(() => !window.__app.treinando && (window.__app.resultado || window.__app.aviso), null, { timeout: 60000 });
  const r = await pg.evaluate(() => { const x = window.__app.resultado; return x && { nota: x.nota, controle: x.controle, nivel: x.veredito.nivel, treino: x.treino, teste: x.teste, vistos: x.vistos.length }; });
  confere(!!r, 'treinou');
  if (r) {
    confere(r.controle < 0.15, `controle perto de zero (${r.controle.toFixed(2)})`);
    if (SURDO) confere(r.nota < 0.1 && r.nivel === 'nao', `sinal sem relação: diz que não aprendeu (${r.nota.toFixed(2)}, ${r.nivel})`);
    else confere(r.nota > 0.2 && r.nivel !== 'nao', `aprende quando há o que aprender (${r.nota.toFixed(2)}, ${r.nivel})`);
  }
  await pg.waitForTimeout(1200);
  await foto('treinado');

  // salvar, abrir de novo e conferir que nada se perdeu
  const espera = pg.waitForEvent('download'); await clica('Salvar gravações');
  const arq = path.join(os.tmpdir(), `esqueleto-${process.pid}.json`); await (await espera).saveAs(arq);
  const antes = await pg.evaluate(() => window.__app.gravacoes.map((g) => [g.poses.length, Object.values(g.enlaces)[0].length, Array.from(Object.values(g.enlaces)[0][5].iq).join()]));
  await pg.evaluate(() => { window.__app.gravacoes = []; });
  await pg.setInputFiles('#arquivo', arq);
  await pg.waitForFunction(() => window.__app.gravacoes.length === 3, null, { timeout: 15000 });
  const depois = await pg.evaluate(() => window.__app.gravacoes.map((g) => [g.poses.length, Object.values(g.enlaces)[0].length, Array.from(Object.values(g.enlaces)[0][5].iq).join()]));
  confere(JSON.stringify(antes) === JSON.stringify(depois), 'o arquivo guarda e devolve tudo igual');
  fs.unlinkSync(arq);

  await clica('Treinar');
  await pg.waitForFunction(() => window.__app.resultado && !window.__app.treinando, null, { timeout: 60000 });
  const r2 = await pg.evaluate(() => window.__app.resultado.nota);
  confere(r && Math.abs(r2 - r.nota) < 0.05, `treinar pelo arquivo dá a mesma nota (${r2.toFixed(3)})`);
  await clica('Desligar a câmera');
  await pg.waitForTimeout(800);
  confere(await pg.evaluate(() => !document.getElementById('video').srcObject), 'a câmera desliga de verdade');
  confere(await pg.evaluate(() => !!(window.__app.fantasma && window.__app.fantasma.vivo)), 'o esqueleto continua só com o sinal');
  await foto('so-wifi');
  confere(erros.length === 0, `sem erros na página (${erros.join(' | ')})`);
  await navegador.close();
  console.log(JSON.stringify({ passou: total - falhas.length, total, falhas, resultado: r }));
  process.exit(falhas.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
